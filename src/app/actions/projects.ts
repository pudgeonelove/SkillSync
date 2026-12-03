"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { ProjectStage, ProjectStatus } from "@/types/database";

const projectStages: ProjectStage[] = ["idea", "prototype", "mvp", "launched"];
type ProjectRoleInput = { title: string; description: string; slots: number; skillIds: number[] };

function value(formData: FormData, key: string) {
  const item = formData.get(key);
  return typeof item === "string" ? item.trim() : "";
}

export async function createProjectAction(formData: FormData) {
  const title = value(formData, "title");
  const tagline = value(formData, "tagline");
  const description = value(formData, "description");
  const stage = value(formData, "stage") as ProjectStage;
  let roles: ProjectRoleInput[];
  try {
    const parsed: unknown = JSON.parse(value(formData, "roles"));
    if (!Array.isArray(parsed) || parsed.length < 1 || parsed.length > 10) throw new Error();
    roles = parsed.map((item: unknown) => {
      if (!item || typeof item !== "object") throw new Error();
      const role = item as { title?: unknown; description?: unknown; slots?: unknown; skillIds?: unknown };
      if (typeof role.title !== "string" || typeof role.description !== "string" || !Number.isInteger(role.slots) || !Array.isArray(role.skillIds)) throw new Error();
      const skillIds = role.skillIds.map(Number);
      if (skillIds.some((id) => !Number.isInteger(id) || id < 1)) throw new Error();
      return { title: role.title.trim(), description: role.description.trim(), slots: role.slots as number, skillIds: [...new Set(skillIds)] };
    });
  } catch {
    redirect("/projects/new?error=role");
  }
  const skillIds = [...new Set(roles.flatMap((role) => role.skillIds))];

  if (title.length < 3 || title.length > 100) redirect("/projects/new?error=title");
  if (tagline.length > 140 || description.length > 3000) redirect("/projects/new?error=description");
  if (!projectStages.includes(stage)) redirect("/projects/new?error=stage");
  if (roles.some((role) => role.title.length < 2 || role.title.length > 80 || role.description.length > 500)) redirect("/projects/new?error=role");
  if (roles.some((role) => role.slots < 1 || role.slots > 20)) redirect("/projects/new?error=slots");

  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) redirect("/auth");
  if (skillIds.length > 0) {
    const { data: validSkills, error } = await supabase.from("skills").select("id").in("id", skillIds);
    if (error || validSkills.length !== skillIds.length) redirect("/projects/new?error=skills");
  }

  const { data: project, error: projectError } = await supabase.from("projects").insert({ owner_id: user.id, title, tagline, description, stage }).select("id").single();
  if (projectError || !project) redirect("/projects/new?error=save");
  const createdRoles = await Promise.all(roles.map((role) => supabase.from("project_roles").insert({ project_id: project.id, title: role.title, description: role.description, slots: role.slots }).select("id").single()));
  const createdRoleRows = createdRoles.flatMap((result) => result.data ? [result.data] : []);
  if (createdRoles.some((result) => result.error) || createdRoleRows.length !== roles.length) {
    await supabase.from("projects").delete().eq("id", project.id);
    redirect("/projects/new?error=save");
  }
  if (skillIds.length > 0) {
    const roleSkillRows = roles.flatMap((role, index) => role.skillIds.map((skill_id) => ({ role_id: createdRoleRows[index].id, skill_id })));
    const { error: roleSkillsError } = await supabase.from("project_role_skills").insert(roleSkillRows);
    if (roleSkillsError) {
      await supabase.from("projects").delete().eq("id", project.id);
      redirect("/projects/new?error=save");
    }
  }

  revalidatePath("/");
  revalidatePath("/projects");
  revalidatePath("/profile");
  redirect(`/projects/${project.id}?created=1`);
}

export async function updateProjectStatusAction(formData: FormData) {
  const projectId = value(formData, "project_id");
  const status = value(formData, "status") as ProjectStatus;
  if (!/^[0-9a-f-]{36}$/i.test(projectId) || !["open", "closed", "archived"].includes(status)) redirect("/projects");
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) redirect("/auth");
  const { error } = await supabase.from("projects").update({ status }).eq("id", projectId).eq("owner_id", user.id);
  if (error) redirect(`/projects/${projectId}?error=update`);
  revalidatePath("/projects");
  revalidatePath(`/projects/${projectId}`);
  redirect(`/projects/${projectId}`);
}

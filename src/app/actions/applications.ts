"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { ApplicationStatus } from "@/types/database";

function text(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

function validId(value: string) {
  return /^[0-9a-f-]{36}$/i.test(value);
}

export async function applyToRoleAction(formData: FormData) {
  const projectId = text(formData, "project_id");
  const roleId = text(formData, "role_id");
  const message = text(formData, "message");
  if (!validId(projectId) || !validId(roleId) || message.length > 1000) redirect("/projects");
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) redirect("/auth");
  const { error } = await supabase.from("applications").insert({ project_id: projectId, role_id: roleId, applicant_id: user.id, message });
  if (error) redirect(`/projects/${projectId}?apply=error`);
  revalidatePath("/projects");
  revalidatePath(`/projects/${projectId}`);
  revalidatePath("/applications");
  redirect(`/projects/${projectId}?apply=sent`);
}

export async function changeApplicationStatusAction(formData: FormData) {
  const applicationId = text(formData, "application_id");
  const status = text(formData, "status") as ApplicationStatus;
  if (!validId(applicationId) || !["accepted", "rejected", "withdrawn"].includes(status)) redirect("/applications");
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) redirect("/auth");
  const { data: application, error: lookupError } = await supabase.from("applications").select("project_id").eq("id", applicationId).maybeSingle();
  if (lookupError || !application) redirect("/applications?view=received&error=update");
  const { error } = await supabase.from("applications").update({ status }).eq("id", applicationId).eq("status", "pending");
  if (error) redirect("/applications?view=received&error=update");
  revalidatePath("/applications");
  revalidatePath("/projects");
  revalidatePath(`/projects/${application.project_id}`);
  redirect("/applications?view=received&updated=1");
}

export async function deleteWithdrawnApplicationAction(formData: FormData) {
  const applicationId = text(formData, "application_id");
  if (!validId(applicationId)) redirect("/applications");
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) redirect("/auth");
  const { data: application, error: lookupError } = await supabase.from("applications").select("project_id").eq("id", applicationId).eq("applicant_id", user.id).maybeSingle();
  if (lookupError || !application) redirect("/applications?view=sent&error=delete");
  const { error } = await supabase.from("applications").delete().eq("id", applicationId).eq("applicant_id", user.id).eq("status", "withdrawn");
  if (error) redirect("/applications?view=sent&error=delete");
  revalidatePath("/applications");
  revalidatePath(`/projects/${application.project_id}`);
  redirect("/applications?view=sent&deleted=1");
}

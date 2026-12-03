import Link from "next/link";
import Image from "next/image";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, ArrowUpRight, Compass } from "lucide-react";
import { Navigation } from "@/components/layout/navigation";
import { Card } from "@/components/ui/card";
import { createClient } from "@/lib/supabase/server";
import { profileInitials, profileStatusLabels } from "@/lib/profile";
import { projectStageLabels } from "@/types/domain";
import type { ProfileStatus } from "@/types/database";

type Props = { params: Promise<{ id: string }> };

export default async function PublicProfilePage({ params }: Props) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) redirect("/auth");
  if (id === user.id) redirect("/profile");

  const [
    { data: profile, error: profileError },
    { data: profileSkills, error: skillsError },
    { data: memberships, error: membershipsError },
  ] = await Promise.all([
    supabase.from("profiles").select("id,username,full_name,avatar_url,bio,direction,desired_role,status,github_url,portfolio_url").eq("id", id).maybeSingle(),
    supabase.from("profile_skills").select("skill_id,level").eq("profile_id", id),
    supabase.from("project_members").select("project_id,role_id,member_type").eq("profile_id", id),
  ]);
  if (profileError) return <ErrorPage name={user.user_metadata.full_name ?? user.email ?? "Участник"} />;
  if (skillsError || membershipsError) return <ErrorPage name={profile?.full_name ?? user.user_metadata.full_name ?? user.email ?? "Участник"} />;
  if (!profile) notFound();

  const projectIds = [...new Set(memberships.map((member) => member.project_id))];
  const roleIds = [...new Set(memberships.flatMap((member) => member.role_id ? [member.role_id] : []))];
  const [{ data: skillRows, error: skillRowsError }, { data: projects, error: projectsError }, { data: roleRows, error: rolesError }] = await Promise.all([
    profileSkills.length ? supabase.from("skills").select("id,name,category").in("id", profileSkills.map((skill) => skill.skill_id)) : Promise.resolve({ data: [], error: null }),
    projectIds.length ? supabase.from("projects").select("id,title,stage,status").in("id", projectIds) : Promise.resolve({ data: [], error: null }),
    roleIds.length ? supabase.from("project_roles").select("id,title").in("id", roleIds) : Promise.resolve({ data: [], error: null }),
  ]);
  if (skillRowsError || projectsError || rolesError) return <ErrorPage name={profile.full_name} />;
  const skillById = new Map(skillRows.map((skill) => [skill.id, skill]));
  const roleById = new Map(roleRows.map((role) => [role.id, role.title]));
  const directions = profile.direction.split(",").map((item) => item.trim()).filter(Boolean);

  return (
    <div className="min-h-screen bg-background">
      <Navigation fullName={user.user_metadata.full_name ?? user.email ?? "Участник"} avatarUrl={null} activePath="/projects" />
      <main className="mx-auto max-w-5xl px-5 py-8 pb-32 sm:px-8 workspace-main lg:px-12 lg:py-10 lg:pb-14">
        <Link href="/projects?view=people" className="mb-6 inline-flex items-center gap-2 text-sm text-muted transition-colors hover:text-foreground"><ArrowLeft size={15} /> К участникам</Link>
        <Card className="overflow-hidden">
          <div className="h-28 bg-[radial-gradient(ellipse_at_18%_0%,rgba(212,255,58,0.14),transparent_55%),linear-gradient(115deg,#151720,#101116)] sm:h-36" />
          <div className="px-5 pb-6 sm:px-8 sm:pb-8">
            <div className="-mt-11 flex flex-wrap items-end justify-between gap-4 sm:-mt-13">
              <div className="grid size-22 place-items-center overflow-hidden rounded-[24px] border-4 border-surface bg-gradient-to-br from-accent/50 to-match font-display text-2xl font-semibold text-foreground sm:size-26">{profile.avatar_url ? <Image src={profile.avatar_url} alt="" width={104} height={104} unoptimized className="size-full object-cover" /> : profileInitials(profile.full_name)}</div>
              <span className={`mb-1 rounded-full border px-3 py-1.5 text-xs font-medium ${statusClass(profile.status)}`}>{profileStatusLabels[profile.status]}</span>
            </div>
            <div className="mt-5 grid gap-8 lg:grid-cols-[1fr_260px]">
              <div><h1 className="font-display text-2xl font-semibold tracking-tight">{profile.full_name}</h1>{profile.username && <p className="mt-1 font-mono text-xs text-muted">@{profile.username}</p>}<div className="mt-3 flex flex-wrap items-center gap-2 text-sm">{profile.desired_role && <span className="rounded-lg border border-match/30 bg-match/10 px-2.5 py-1 text-match-soft">{profile.desired_role}</span>}{directions.length > 0 && <span className="inline-flex items-center gap-1 text-muted"><Compass size={14} />{directions.join(" · ")}</span>}</div>{profile.bio && <p className="mt-5 max-w-2xl whitespace-pre-wrap text-sm leading-7 text-muted">{profile.bio}</p>}</div>
              <div className="space-y-2"><h2 className="mb-3 text-sm font-medium text-muted">Ссылки</h2>{profile.github_url && <a href={profile.github_url} target="_blank" rel="noreferrer" className="flex min-h-11 items-center justify-between rounded-xl border border-border bg-surface-sunken px-3 text-sm text-muted transition-colors hover:text-foreground">GitHub <ArrowUpRight size={14} /></a>}{profile.portfolio_url && <a href={profile.portfolio_url} target="_blank" rel="noreferrer" className="flex min-h-11 items-center justify-between rounded-xl border border-border bg-surface-sunken px-3 text-sm text-muted transition-colors hover:text-foreground">Портфолио <ArrowUpRight size={14} /></a>}{!profile.github_url && !profile.portfolio_url && <p className="text-sm text-muted">Ссылки не добавлены.</p>}</div>
            </div>
          </div>
        </Card>
        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          <Card className="p-5 sm:p-6"><h2 className="font-display text-base font-medium">Навыки</h2>{profileSkills.length ? <div className="mt-4 space-y-3">{profileSkills.map(({ skill_id, level }) => { const skill = skillById.get(skill_id); return skill && <div key={skill_id} className="flex items-center justify-between gap-3 rounded-xl border border-border bg-surface-sunken px-3 py-2.5"><div><p className="text-sm font-medium">{skill.name}</p><p className="mt-0.5 text-xs text-muted">{skill.category}</p></div><span className="font-mono text-xs text-match-soft">{level}/5</span></div>; })}</div> : <p className="mt-4 text-sm text-muted">Навыки пока не добавлены.</p>}</Card>
          <Card className="p-5 sm:p-6"><h2 className="font-display text-base font-medium">Проекты и команды</h2>{projects.length ? <div className="mt-4 space-y-3">{projects.map((project) => { const membership = memberships.find((member) => member.project_id === project.id); return <Link key={project.id} href={`/projects/${project.id}`} className="flex items-center justify-between gap-3 rounded-xl border border-border bg-surface-sunken p-3 transition-colors hover:border-border-strong hover:bg-surface-raised"><span><span className="block text-sm font-medium">{project.title}</span><span className="mt-1 block text-xs text-muted">{membership?.member_type === "owner" ? "Основатель" : roleById.get(membership?.role_id ?? "") ?? "Участник"} · {projectStageLabels[project.stage]}</span></span><ArrowUpRight size={15} className="shrink-0 text-muted" /></Link>; })}</div> : <p className="mt-4 text-sm text-muted">Пока нет проектов или команд.</p>}</Card>
        </div>
      </main>
    </div>
  );
}

function statusClass(status: ProfileStatus) {
  if (status === "looking_for_team") return "border-match/30 bg-match/10 text-match-soft";
  if (status === "building_project") return "border-accent/30 bg-accent/10 text-accent";
  return "border-success/30 bg-success/10 text-success";
}

function ErrorPage({ name }: { name: string }) {
  return <div className="min-h-screen bg-background"><Navigation fullName={name} avatarUrl={null} activePath="/projects" /><main className="mx-auto max-w-4xl px-5 py-12 workspace-main lg:px-12"><div role="alert" className="rounded-2xl border border-danger/30 bg-danger/10 p-6 text-sm leading-6 text-danger-soft">Не удалось загрузить профиль участника. Обновите страницу.</div></main></div>;
}

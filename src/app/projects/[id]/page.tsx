import Link from "next/link";
import Image from "next/image";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, ArrowRight, UsersRound } from "lucide-react";
import { applyToRoleAction } from "@/app/actions/applications";
import { updateProjectStatusAction } from "@/app/actions/projects";
import { Navigation } from "@/components/layout/navigation";
import { Card } from "@/components/ui/card";
import { SubmitButton } from "@/components/ui/submit-button";
import { CopyProjectLink } from "@/components/projects/copy-project-link";
import { ClearProjectDraft } from "@/components/projects/clear-project-draft";
import { createClient } from "@/lib/supabase/server";
import { profileInitials } from "@/lib/profile";
import { projectStageLabels } from "@/types/domain";
import type { ProjectStatus } from "@/types/database";

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ apply?: string; error?: string; created?: string }> };
type ProjectStatusLabel = Record<ProjectStatus, string>;
const projectStatusLabels: ProjectStatusLabel = { open: "Набор открыт", closed: "Набор закрыт", archived: "В архиве" };

export default async function ProjectDetailPage({ params, searchParams }: Props) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) redirect("/auth");
  const [
    { data: project, error: projectError },
    { data: roles, error: rolesError },
    { data: members, error: membersError },
  ] = await Promise.all([
    supabase.from("projects").select("id,owner_id,title,tagline,description,stage,status,created_at").eq("id", id).maybeSingle(),
    supabase.from("project_roles").select("id,title,description,slots,is_open").eq("project_id", id).order("created_at"),
    supabase.from("project_members").select("profile_id,role_id,member_type").eq("project_id", id),
  ]);
  if (projectError) return <PageError fullName={user.email ?? "Участник"} />;
  if (rolesError || membersError) return <PageError fullName={user.email ?? "Участник"} />;
  if (!project) notFound();

  const roleIds = roles.map((role) => role.id);
  const profileIds = [...new Set([project.owner_id, ...members.map((member) => member.profile_id)])];
  const [{ data: roleSkills, error: roleSkillsError }, { data: profiles, error: profilesError }, { data: applications, error: applicationsError }] = await Promise.all([
    roleIds.length ? supabase.from("project_role_skills").select("role_id,skill_id").in("role_id", roleIds) : Promise.resolve({ data: [], error: null }),
    supabase.from("profiles").select("id,full_name,avatar_url,desired_role,direction").in("id", profileIds),
    roleIds.length ? supabase.from("applications").select("role_id,status").eq("applicant_id", user.id).in("role_id", roleIds) : Promise.resolve({ data: [], error: null }),
  ]);
  if (roleSkillsError || profilesError || applicationsError) return <PageError fullName={user.email ?? "Участник"} />;
  const skillIds = [...new Set(roleSkills.map((row) => row.skill_id))];
  const { data: skills, error: skillsError } = skillIds.length ? await supabase.from("skills").select("id,name").in("id", skillIds) : { data: [], error: null };
  if (skillsError) return <PageError fullName={user.email ?? "Участник"} />;

  const profileById = new Map(profiles.map((profile) => [profile.id, profile]));
  const skillById = new Map(skills.map((skill) => [skill.id, skill.name]));
  const owner = profileById.get(project.owner_id);
  const isOwner = project.owner_id === user.id;
  const isMember = members.some((member) => member.profile_id === user.id);
  const profileName = user.user_metadata.full_name ?? user.email ?? "Участник";

  return (
    <div className="min-h-screen bg-background">
      <Navigation fullName={profileName} avatarUrl={null} activePath="/projects" />
      <main className="mx-auto max-w-5xl px-5 py-8 pb-32 sm:px-8 workspace-main lg:px-12 lg:py-10 lg:pb-14">
        <Link href="/projects" className="mb-6 inline-flex items-center gap-2 text-sm text-muted transition-colors hover:text-foreground"><ArrowLeft size={15} /> К проектам</Link>
        {query.apply === "sent" && <p role="status" className="mb-5 rounded-xl border border-success/30 bg-success/10 p-3 text-sm text-success">Отклик отправлен. Его статус можно посмотреть в разделе «Заявки».</p>}
        {query.created === "1" && <><ClearProjectDraft /><p role="status" className="mb-5 rounded-xl border border-success/30 bg-success/10 p-3 text-sm text-success">Проект опубликован.</p></>}
        {query.apply === "error" && <p role="alert" className="mb-5 rounded-xl border border-danger/30 bg-danger/10 p-3 text-sm text-danger-soft">Не удалось отправить отклик. Возможно, роль уже закрыта или вы уже откликались.</p>}
        {query.error === "update" && <p role="alert" className="mb-5 rounded-xl border border-danger/30 bg-danger/10 p-3 text-sm text-danger-soft">Не удалось изменить статус проекта.</p>}
        <Card className="p-5 sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-4"><div><p className="text-sm text-muted">{projectStageLabels[project.stage]} · {projectStatusLabels[project.status]}</p><h1 className="mt-2 font-display text-2xl font-semibold tracking-tight sm:text-3xl">{project.title}</h1>{project.tagline && <p className="mt-3 text-base leading-7 text-muted">{project.tagline}</p>}</div><div className="flex flex-wrap items-center gap-2">{isOwner && <OwnerControls projectId={project.id} status={project.status} />}<CopyProjectLink /></div></div>
          <p className="mt-6 whitespace-pre-wrap text-sm leading-7 text-muted">{project.description || "Описание пока не добавлено."}</p>
          <div className="mt-6 flex items-center gap-3 border-t border-border pt-5"><span className="grid size-10 place-items-center overflow-hidden rounded-full border border-border bg-surface-raised font-display text-xs text-accent">{owner?.avatar_url ? <Image src={owner.avatar_url} alt="" width={40} height={40} unoptimized className="size-full object-cover" /> : profileInitials(owner?.full_name ?? "Участник")}</span><p className="text-sm">Проект создал <span className="font-medium">{owner?.full_name ?? "Участник SkillSync"}</span></p></div>
        </Card>

        <section className="mt-7" aria-labelledby="roles-title"><h2 id="roles-title" className="mb-4 font-display text-lg font-medium">Роли в команде</h2>{roles.length === 0 ? <Card className="p-5 text-sm text-muted">В проекте пока не указаны роли.</Card> : <div className="grid gap-4 lg:grid-cols-2">{roles.map((role) => {
          const filled = members.filter((member) => member.role_id === role.id).length;
          const tags = roleSkills.filter((row) => row.role_id === role.id).map((row) => skillById.get(row.skill_id)).filter((name): name is string => Boolean(name));
          const application = applications.find((item) => item.role_id === role.id);
          const canApply = !isOwner && !isMember && project.status === "open" && role.is_open && !application;
          return <Card key={role.id} className="p-5"><div className="flex items-start justify-between gap-4"><div><h3 className="font-semibold">{role.title}</h3><p className="mt-1 text-xs text-muted">{role.is_open ? "Набор открыт" : "Роль закрыта"} · {filled} из {role.slots} мест</p></div><span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface-sunken px-2.5 py-1 text-xs text-muted"><UsersRound size={13} />{filled}/{role.slots}</span></div>{role.description && <p className="mt-3 text-sm leading-6 text-muted">{role.description}</p>}{tags.length > 0 && <div className="mt-4 flex flex-wrap gap-2">{tags.map((tag) => <span key={tag} className="rounded-lg border border-match/25 bg-match/10 px-2.5 py-1 text-xs text-match-soft">{tag}</span>)}</div>}
            {canApply ? <form action={applyToRoleAction} className="mt-5 border-t border-border pt-4"><input type="hidden" name="project_id" value={project.id} /><input type="hidden" name="role_id" value={role.id} /><label className="block text-sm font-medium">Короткое сообщение<textarea name="message" maxLength={1000} rows={3} placeholder="Расскажи, чем заинтересовала роль и что можешь привнести." className="mt-2 w-full rounded-xl border border-border bg-surface-sunken px-3 py-2.5 text-sm leading-6 placeholder:text-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent" /></label><SubmitButton pendingText="Отправка..." className="mt-3 min-h-10 rounded-lg px-3" >Откликнуться <ArrowRight size={15} /></SubmitButton></form> : application ? <p className="mt-5 border-t border-border pt-4 text-sm text-muted">Ты уже откликнулся на эту роль. Статус: {application.status === "pending" ? "на рассмотрении" : application.status === "accepted" ? "принят" : application.status === "rejected" ? "отклонён" : "отозван"}.</p> : isMember ? <p className="mt-5 border-t border-border pt-4 text-sm text-muted">Ты уже в команде этого проекта.</p> : !role.is_open || project.status !== "open" ? <p className="mt-5 border-t border-border pt-4 text-sm text-muted">Набор на эту роль закрыт.</p> : null}
          </Card>;
        })}</div>}</section>

        <section className="mt-7" aria-labelledby="members-title"><h2 id="members-title" className="mb-4 font-display text-lg font-medium">Участники</h2><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{members.map((member) => { const profile = profileById.get(member.profile_id); return <Link key={member.profile_id} href={`/profile/${member.profile_id}`} className="flex items-center gap-3 rounded-xl border border-border bg-surface px-4 py-3 transition-colors hover:border-border-strong hover:bg-surface-raised"><span className="grid size-9 place-items-center overflow-hidden rounded-full bg-surface-raised font-display text-xs text-accent">{profile?.avatar_url ? <Image src={profile.avatar_url} alt="" width={36} height={36} unoptimized className="size-full object-cover" /> : profileInitials(profile?.full_name ?? "Участник")}</span><span className="min-w-0"><span className="block truncate text-sm font-medium">{profile?.full_name ?? "Участник"}</span><span className="mt-0.5 block truncate text-xs text-muted">{member.member_type === "owner" ? "Основатель" : roles.find((role) => role.id === member.role_id)?.title ?? "Участник"}</span></span></Link>; })}</div></section>
      </main>
    </div>
  );
}

function OwnerControls({ projectId, status }: { projectId: string; status: ProjectStatus }) {
  return <form action={updateProjectStatusAction} className="flex flex-wrap gap-2"><input type="hidden" name="project_id" value={projectId} /><label className="sr-only" htmlFor="project-status">Статус проекта</label><select id="project-status" name="status" defaultValue={status} className="min-h-10 rounded-lg border border-border bg-surface-sunken px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"><option value="open">Набор открыт</option><option value="closed">Закрыть набор</option><option value="archived">В архив</option></select><SubmitButton variant="secondary" pendingText="Сохранение..." className="min-h-10 rounded-lg px-3">Сохранить</SubmitButton></form>;
}

function PageError({ fullName }: { fullName: string }) {
  return <div className="min-h-screen bg-background"><Navigation fullName={fullName} avatarUrl={null} activePath="/projects" /><main className="mx-auto max-w-4xl px-5 py-12 workspace-main lg:px-12"><div role="alert" className="rounded-2xl border border-danger/30 bg-danger/10 p-6 text-sm leading-6 text-danger-soft">Не удалось загрузить проект. Обновите страницу и попробуйте снова.</div></main></div>;
}

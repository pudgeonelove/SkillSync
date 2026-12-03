import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, ArrowUpRight, Inbox, Send } from "lucide-react";
import { changeApplicationStatusAction, deleteWithdrawnApplicationAction } from "@/app/actions/applications";
import { Navigation } from "@/components/layout/navigation";
import { LinkPendingIndicator } from "@/components/layout/link-pending-indicator";
import { Card } from "@/components/ui/card";
import { SubmitButton } from "@/components/ui/submit-button";
import { createClient } from "@/lib/supabase/server";
import { applicationStatusLabels, projectStageLabels } from "@/types/domain";
import type { ApplicationStatus } from "@/types/database";

type Props = { searchParams: Promise<{ view?: string; error?: string; updated?: string; deleted?: string }> };
type StatusTone = Record<ApplicationStatus, string>;
const statusTone: StatusTone = { pending: "border-warning/30 bg-warning/10 text-warning", accepted: "border-success/30 bg-success/10 text-success", rejected: "border-danger/30 bg-danger/10 text-danger-soft", withdrawn: "border-border bg-surface-sunken text-muted" };

export default async function ApplicationsPage({ searchParams }: Props) {
  const params = await searchParams;
  const view = params.view === "received" ? "received" : "sent";
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) redirect("/auth");
  const fullName = user.user_metadata.full_name ?? user.email ?? "Участник";

  if (view === "sent") {
    const { data: applications, error } = await supabase.from("applications").select("id,project_id,role_id,message,status,created_at").eq("applicant_id", user.id).order("created_at", { ascending: false });
    if (error) return <PageError fullName={fullName} />;
    const projectIds = [...new Set(applications.map((item) => item.project_id))];
    const roleIds = [...new Set(applications.map((item) => item.role_id))];
    const [{ data: projects, error: projectsError }, { data: roles, error: rolesError }] = await Promise.all([
      projectIds.length ? supabase.from("projects").select("id,title,stage").in("id", projectIds) : Promise.resolve({ data: [], error: null }),
      roleIds.length ? supabase.from("project_roles").select("id,title").in("id", roleIds) : Promise.resolve({ data: [], error: null }),
    ]);
    if (projectsError || rolesError) return <PageError fullName={fullName} />;
    return <Shell fullName={fullName} view={view}>
      {params.error && <Alert message="Не удалось выполнить действие. Обновите страницу и попробуйте снова." />}
      {params.deleted && <Notice message="Отозванный отклик удалён. Теперь можно откликнуться на эту роль снова." />}
      {applications.length === 0 ? <Empty icon={<Send size={19} />} title="Ты ещё не отправлял отклики" detail="Открой проект и выбери роль, в которой хочешь участвовать." action={<Link href="/projects" prefetch={true} className="action-link mt-4 inline-flex min-h-10 items-center gap-2 rounded-lg bg-accent px-3 text-sm font-semibold text-accent-foreground hover:bg-accent-hover">Смотреть проекты <ArrowRight size={15} /></Link>} /> : <div className="space-y-3">{applications.map((application) => {
        const project = projects.find((item) => item.id === application.project_id);
        const role = roles.find((item) => item.id === application.role_id);
        return <Card key={application.id} className="application-card p-5"><div className="flex flex-wrap items-start justify-between gap-3"><div><Link href={`/projects/${application.project_id}`} className="inline-flex items-center gap-1 font-medium transition-colors hover:text-accent focus-visible:underline">{project?.title ?? "Проект"}<ArrowUpRight size={14} aria-hidden="true" /></Link><p className="mt-1 font-mono text-xs text-muted">{role?.title ?? "Роль"}{project && ` · ${projectStageLabels[project.stage]}`}</p></div><span className={`rounded-full border px-2.5 py-1 font-mono text-xs ${statusTone[application.status]}`}>{applicationStatusLabels[application.status]}</span></div>{application.message && <p className="mt-3 rounded-xl border border-border bg-surface-sunken p-3 text-sm leading-6 text-muted">{application.message}</p>}<div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4"><time className="font-mono text-xs text-muted" dateTime={application.created_at}>{formatDate(application.created_at)}</time>{application.status === "pending" && <StatusButton id={application.id} status="withdrawn" label="Отозвать" variant="secondary" />}{application.status === "withdrawn" && <form action={deleteWithdrawnApplicationAction}><input type="hidden" name="application_id" value={application.id} /><button className="action-link min-h-9 rounded-lg border border-border bg-surface-raised px-3 text-sm text-muted hover:border-danger/40 hover:text-danger-soft">Удалить отклик</button></form>}</div></Card>;
      })}</div>}
    </Shell>;
  }

  const { data: ownedProjects, error: ownedProjectsError } = await supabase.from("projects").select("id,title,stage,status").eq("owner_id", user.id).order("created_at", { ascending: false });
  if (ownedProjectsError) return <PageError fullName={fullName} />;
  const ownedProjectIds = ownedProjects.map((project) => project.id);
  if (ownedProjectIds.length === 0) return <Shell fullName={fullName} view={view}><Empty icon={<Inbox size={19} />} title="У тебя пока нет проектов" detail="Создай проект, и заявки участников на его роли будут собраны здесь." action={<Link href="/projects/new" prefetch={true} className="action-link mt-4 inline-flex min-h-10 items-center gap-2 rounded-lg border border-border bg-surface-raised px-3 text-sm font-medium hover:border-border-strong hover:bg-surface">Создать проект <ArrowRight size={15} /></Link>} /></Shell>;
  const { data: applications, error: applicationsError } = await supabase.from("applications").select("id,project_id,role_id,applicant_id,message,status,created_at").in("project_id", ownedProjectIds).order("created_at", { ascending: false });
  if (applicationsError) return <PageError fullName={fullName} />;
  if (applications.length === 0) return <Shell fullName={fullName} view={view}><Empty icon={<Inbox size={19} />} title="Пока нет откликов" detail="Здесь появятся заявки на открытые роли в твоих проектах." action={<Link href="/projects" prefetch={true} className="action-link mt-4 inline-flex min-h-10 items-center gap-2 rounded-lg border border-border bg-surface-raised px-3 text-sm font-medium hover:border-border-strong hover:bg-surface">Открыть проекты <ArrowRight size={15} /></Link>} /></Shell>;
  const roleIds = [...new Set(applications.map((item) => item.role_id))];
  const profileIds = [...new Set(applications.map((item) => item.applicant_id))];
  const [rolesResult, applicantsResult, membersResult, profileSkillsResult, skillsResult, scoreRows] = await Promise.all([
    roleIds.length ? supabase.from("project_roles").select("id,project_id,title,slots,is_open").in("id", roleIds) : Promise.resolve({ data: [], error: null }),
    profileIds.length ? supabase.from("profiles").select("id,full_name,avatar_url,desired_role,direction,status").in("id", profileIds) : Promise.resolve({ data: [], error: null }),
    roleIds.length ? supabase.from("project_members").select("role_id").in("role_id", roleIds) : Promise.resolve({ data: [], error: null }),
    profileIds.length ? supabase.from("profile_skills").select("profile_id,skill_id,level").in("profile_id", profileIds) : Promise.resolve({ data: [], error: null }),
    supabase.from("skills").select("id,name"),
    Promise.all(applications.map(async (application) => {
      const { data, error } = await supabase.rpc("role_match_score", { p_role_id: application.role_id, p_profile_id: application.applicant_id });
      return [application.id, error ? null : data] as const;
    })),
  ]);
  const { data: roles, error: rolesError } = rolesResult;
  const { data: applicants, error: applicantsError } = applicantsResult;
  const { data: members, error: membersError } = membersResult;
  const { data: profileSkills, error: profileSkillsError } = profileSkillsResult;
  const { data: skills, error: skillsError } = skillsResult;
  if (rolesError || applicantsError || membersError || profileSkillsError || skillsError) return <PageError fullName={fullName} />;
  const skillById = new Map(skills.map((skill) => [skill.id, skill.name]));
  const pendingCount = applications.filter((item) => item.status === "pending").length;
  const scoresByApplicationId = new Map(scoreRows);

  return <Shell fullName={fullName} view={view}>
    {params.error && <Alert message="Не удалось выполнить действие. Проверь, что заявка ещё ожидает решения и в роли есть место." />}
    {params.updated && <Notice message="Статус заявки обновлён." />}
    {pendingCount === 0 && <p className="mb-4 text-sm text-muted">Новых заявок нет.</p>}
    {pendingCount > 0 && <p className="mb-4 text-sm text-muted">Новых заявок: <span className="font-medium text-foreground">{pendingCount}</span></p>}
    <div className="application-list space-y-4">{applications.map((application) => {
      const role = roles.find((item) => item.id === application.role_id);
      const project = ownedProjects.find((item) => item.id === application.project_id);
      const applicant = applicants.find((item) => item.id === application.applicant_id);
      const filled = members.filter((member) => member.role_id === application.role_id).length;
      const hasSpace = Boolean(role && filled < role.slots);
      const profileTags = profileSkills.filter((row) => row.profile_id === application.applicant_id).map((row) => skillById.get(row.skill_id)).filter((name): name is string => Boolean(name)).slice(0, 8);
      return <Card key={application.id} className="application-card p-5 sm:p-6"><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-xs text-muted">{project?.title ?? "Проект"} · {role?.title ?? "Роль"}</p><h2 className="mt-2 font-display text-lg font-medium">{applicant?.full_name ?? "Участник"}</h2><p className="mt-1 text-sm text-muted">{applicant?.desired_role || applicant?.direction || "Роль не указана"}</p></div><span className={`rounded-full border px-2.5 py-1 text-xs ${statusTone[application.status]}`}>{applicationStatusLabels[application.status]}</span></div>
        {application.message && <p className="mt-4 rounded-xl border border-border bg-surface-sunken p-3 text-sm leading-6">{application.message}</p>}
        {profileTags.length > 0 && <div className="mt-4 flex flex-wrap gap-2">{profileTags.map((tag) => <span key={tag} className="rounded-lg border border-match/25 bg-match/10 px-2.5 py-1 text-xs text-match-soft">{tag}</span>)}</div>}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4"><div><time className="text-xs text-muted" dateTime={application.created_at}>{formatDate(application.created_at)}</time>{role && <p className="mt-1 text-xs text-muted">В роли занято {filled} из {role.slots} мест</p>}<p className="mt-1 text-xs text-muted">Совпадение навыков: {scoresByApplicationId.get(application.id) ?? "—"}{scoresByApplicationId.get(application.id) === null || scoresByApplicationId.get(application.id) === undefined ? "" : "%"}</p></div><div className="flex flex-wrap items-center gap-2"><Link href={`/profile/${application.applicant_id}`} className="action-link inline-flex min-h-9 items-center rounded-lg border border-border bg-surface-raised px-3 text-sm hover:border-border-strong hover:bg-surface">Профиль</Link>{application.status === "pending" && <><StatusButton id={application.id} status="rejected" label="Отклонить" variant="secondary" />{hasSpace ? <StatusButton id={application.id} status="accepted" label="Принять" /> : <span className="text-xs text-muted">Свободных мест нет</span>}</>}</div></div>
      </Card>;
    })}</div>
  </Shell>;
}

function Shell({ fullName, view, children }: { fullName: string; view: string; children: React.ReactNode }) {
  const sent = view === "sent";
  const base = "/applications";
  return <div className="min-h-screen bg-background"><Navigation fullName={fullName} avatarUrl={null} activePath="/applications" /><main className="mx-auto max-w-5xl px-5 py-8 pb-32 sm:px-8 workspace-main lg:px-12 lg:py-10 lg:pb-14"><div className="mb-6"><p className="font-mono text-xs text-accent">Твои отклики</p><h1 className="mt-2 font-display text-3xl font-semibold tracking-tight sm:text-4xl">Заявки</h1><p className="mt-2 text-sm text-muted">Следи за ответами на свои заявки и разбирай отклики на роли в проектах.</p></div><div className="mb-6 flex gap-2 border-b border-border"><Link href={`${base}?view=sent`} prefetch={true} aria-current={sent ? "page" : undefined} className={`workspace-tab relative -mb-px border-b-2 px-3 py-3 text-sm ${sent ? "border-accent text-foreground" : "border-transparent text-muted hover:text-foreground"}`}><span className="inline-flex items-center gap-2"><Send size={15} />Исходящие</span><LinkPendingIndicator /></Link><Link href={`${base}?view=received`} prefetch={true} aria-current={!sent ? "page" : undefined} className={`workspace-tab relative -mb-px border-b-2 px-3 py-3 text-sm ${!sent ? "border-accent text-foreground" : "border-transparent text-muted hover:text-foreground"}`}><span className="inline-flex items-center gap-2"><Inbox size={15} />Входящие</span><LinkPendingIndicator /></Link></div>{children}</main></div>;
}

function StatusButton({ id, status, label, variant = "default" }: { id: string; status: ApplicationStatus; label: string; variant?: "default" | "secondary" }) {
  return <form action={changeApplicationStatusAction}><input type="hidden" name="application_id" value={id} /><input type="hidden" name="status" value={status} /><SubmitButton variant={variant} pendingText="Сохранение..." className={`min-h-9 rounded-lg px-3 text-sm ${variant === "default" ? "bg-accent text-accent-foreground hover:bg-accent-hover" : "border border-border bg-surface-raised hover:border-border-strong hover:bg-surface"}`}>{label}</SubmitButton></form>;
}

function Empty({ icon, title, detail, action }: { icon: React.ReactNode; title: string; detail: string; action?: React.ReactNode }) {
  return <Card className="px-6 py-12 text-center"><span className="mx-auto grid size-11 place-items-center rounded-xl border border-border bg-surface-raised text-accent">{icon}</span><h2 className="mt-4 font-display text-lg font-medium">{title}</h2><p className="mx-auto mt-2 max-w-md text-sm leading-6 text-muted">{detail}</p>{action}</Card>;
}

function Alert({ message }: { message: string }) {
  return <p role="alert" className="mb-4 rounded-xl border border-danger/30 bg-danger/10 p-3 text-sm text-danger-soft">{message}</p>;
}

function Notice({ message }: { message: string }) {
  return <p role="status" className="mb-4 rounded-xl border border-success/30 bg-success/10 p-3 text-sm text-success">{message}</p>;
}

function PageError({ fullName }: { fullName: string }) {
  return <div className="min-h-screen bg-background"><Navigation fullName={fullName} avatarUrl={null} activePath="/applications" /><main className="mx-auto max-w-4xl px-5 py-12 workspace-main lg:px-12"><div role="alert" className="rounded-2xl border border-danger/30 bg-danger/10 p-6 text-sm leading-6 text-danger-soft">Не удалось загрузить заявки. Обновите страницу и попробуйте снова.</div></main></div>;
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("ru-RU", { day: "numeric", month: "short", year: "numeric" }).format(new Date(value));
}

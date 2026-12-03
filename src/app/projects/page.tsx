import Link from "next/link";
import Image from "next/image";
import { redirect } from "next/navigation";
import { ArrowRight, ArrowUpRight, Search, UsersRound } from "lucide-react";
import { Navigation } from "@/components/layout/navigation";
import { LinkPendingIndicator } from "@/components/layout/link-pending-indicator";
import { Card } from "@/components/ui/card";
import { createClient } from "@/lib/supabase/server";
import { profileStatusLabels } from "@/lib/profile";
import { routeReady } from "@/lib/navigation";
import { projectStageLabels } from "@/types/domain";
import type { ProjectStage } from "@/types/database";

type SearchParams = Promise<{ view?: string; q?: string; stage?: string; skill?: string }>;
type SkillRow = { id: number; name: string; category: string };
type PeopleProfile = { id: string; full_name: string; avatar_url: string | null; direction: string; desired_role: string; status: keyof typeof profileStatusLabels };

const stages = Object.entries(projectStageLabels) as Array<[ProjectStage, string]>;

function safeTerm(value: string) {
  return value.replace(/[%,_*()]/g, " ").trim().slice(0, 80);
}

function initials(name: string) {
  return name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toLocaleUpperCase("ru-RU")).join("") || "SS";
}

function queryLink(view: string, query: string) {
  const params = new URLSearchParams();
  params.set("view", view);
  if (query) params.set("q", query);
  return `/projects?${params.toString()}`;
}

export default async function ProjectsPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const view = params.view === "people" ? "people" : "projects";
  const query = safeTerm(typeof params.q === "string" ? params.q : "");
  const stage = stages.some(([value]) => value === params.stage) ? params.stage as ProjectStage : "";
  const skillId = /^\d+$/.test(params.skill ?? "") ? Number(params.skill) : null;
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) redirect("/auth");

  if (view === "people") {
    let profilesQuery = supabase.from("profiles").select("id,full_name,avatar_url,direction,desired_role,status").order("full_name").limit(60);
    if (query) profilesQuery = profilesQuery.or(`full_name.ilike.%${query}%,desired_role.ilike.%${query}%,direction.ilike.%${query}%`);
    let skillRows: SkillRow[];
    let profiles: PeopleProfile[];
    if (skillId !== null) {
      const [{ data: matchingSkills, error: matchingSkillsError }, { data: loadedSkills, error: skillError }] = await Promise.all([
        supabase.from("profile_skills").select("profile_id").eq("skill_id", skillId),
        supabase.from("skills").select("id,name,category").order("category").order("name"),
      ]);
      if (matchingSkillsError) return <PageError fullName={user.email ?? "Участник"} message="Не удалось отфильтровать участников по навыку." />;
      if (skillError) return <PageError fullName={user.email ?? "Участник"} message="Не удалось загрузить список навыков. Обновите страницу." />;
      skillRows = loadedSkills;
      const matchingProfileIds = [...new Set(matchingSkills.map((row) => row.profile_id))];
      if (matchingProfileIds.length === 0) {
        profiles = [];
      } else {
        const { data: filteredProfiles, error: profilesError } = await profilesQuery.in("id", matchingProfileIds);
        if (profilesError) return <PageError fullName={user.email ?? "Участник"} message="Не удалось загрузить участников. Обновите страницу и попробуйте снова." />;
        profiles = filteredProfiles;
      }
    } else {
      const [{ data: loadedProfiles, error: profilesError }, { data: loadedSkills, error: skillError }] = await Promise.all([profilesQuery, supabase.from("skills").select("id,name,category").order("category").order("name")]);
      if (profilesError) return <PageError fullName={user.email ?? "Участник"} message="Не удалось загрузить участников. Обновите страницу и попробуйте снова." />;
      if (skillError) return <PageError fullName={user.email ?? "Участник"} message="Не удалось загрузить список навыков. Обновите страницу." />;
      profiles = loadedProfiles;
      skillRows = loadedSkills;
    }
    const profileIds = profiles.map((profile) => profile.id);
    const { data: profileSkills, error: profileSkillsError } = profileIds.length
      ? await supabase.from("profile_skills").select("profile_id,skill_id,level").in("profile_id", profileIds)
      : { data: [], error: null };
    if (profileSkillsError) return <PageError fullName={user.email ?? "Участник"} message="Не удалось загрузить навыки участников." />;
    const skillsById = new Map(skillRows.map((skill) => [skill.id, skill]));

    return (
      <ProjectsShell fullName={user.user_metadata.full_name ?? user.email ?? "Участник"} activePath="/projects">
        <Header view={view} query={query} />
        <SearchForm query={query} view={view} stage={stage} skillId={skillId} skills={skillRows} />
        {profiles.length === 0 ? <EmptyState title={query || skillId ? "По этим условиям никого не нашли" : "Пока нет участников"} detail={query || skillId ? "Измени запрос или навык либо сбрось фильтры." : "Пока нет участников с заполненными профилями. Можно посмотреть открытые проекты."} action={query || skillId ? <Link href="/projects?view=people" prefetch={true} className="action-link mt-4 inline-flex min-h-10 items-center gap-2 rounded-lg border border-border bg-surface-raised px-3 text-sm font-medium hover:border-border-strong hover:bg-surface">Сбросить фильтры <ArrowRight size={15} /></Link> : <Link href="/projects" prefetch={true} className="action-link mt-4 inline-flex min-h-10 items-center gap-2 rounded-lg bg-accent px-3 text-sm font-semibold text-accent-foreground hover:bg-accent-hover">Посмотреть проекты <ArrowRight size={15} /></Link>} /> : (
          <div className="project-list-grid grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {profiles.map((profile) => {
              const tags = profileSkills.filter((row) => row.profile_id === profile.id).map((row) => skillsById.get(row.skill_id)).filter((skill): skill is SkillRow => Boolean(skill)).slice(0, 5);
              return (
                <Link key={profile.id} href={`/profile/${profile.id}`} className="panel-card-link rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-4 focus-visible:ring-offset-background">
                  <Card interactive className="project-list-card h-full p-5">
                    <div className="flex items-center gap-3">
                      <span className="grid size-11 shrink-0 place-items-center overflow-hidden rounded-full border border-border bg-surface-raised font-display text-sm text-accent">{profile.avatar_url ? <Image src={profile.avatar_url} alt="" width={44} height={44} unoptimized className="size-full object-cover" /> : initials(profile.full_name)}</span>
                      <div className="min-w-0"><h2 className="truncate font-medium">{profile.full_name}</h2><p className="mt-1 truncate text-sm text-muted">{profile.desired_role || profile.direction || profileStatusLabels[profile.status]}</p></div>
                    </div>
                    {tags.length > 0 && <div className="mt-4 flex flex-wrap gap-2">{tags.map((skill) => <span key={skill.id} className="rounded-lg border border-match/25 bg-match/10 px-2.5 py-1 font-mono text-xs text-match-soft">{skill.name}</span>)}</div>}
                    <span className="interactive-cta mt-5 inline-flex items-center gap-2 text-sm font-medium text-muted">Профиль участника <ArrowUpRight size={15} /></span>
                  </Card>
                </Link>
              );
            })}
          </div>
        )}
      </ProjectsShell>
    );
  }

  let projectsQuery = supabase.from("projects").select("id,owner_id,title,tagline,description,stage,status,created_at").neq("status", "archived").order("created_at", { ascending: false }).limit(100);
  if (stage) projectsQuery = projectsQuery.eq("stage", stage);
  if (query) projectsQuery = projectsQuery.or(`title.ilike.%${query}%,tagline.ilike.%${query}%`);
  const [{ data: projects, error: projectsError }, { data: skillRows, error: skillError }] = await Promise.all([
    projectsQuery,
    supabase.from("skills").select("id,name,category").order("category").order("name"),
  ]);
  if (skillError) return <PageError fullName={user.email ?? "Участник"} message="Не удалось загрузить список навыков. Обновите страницу." />;
  if (projectsError) return <PageError fullName={user.email ?? "Участник"} message="Не удалось загрузить проекты. Обновите страницу и попробуйте снова." />;
  const projectIds = projects.map((project) => project.id);
  const ownerIds = [...new Set(projects.map((project) => project.owner_id))];
  const { data: roleRows, error: rolesError } = projectIds.length
    ? await supabase.from("project_roles").select("id,project_id,title,description,slots,is_open").in("project_id", projectIds)
    : { data: [], error: null };
  const roleIds = (roleRows ?? []).map((role) => role.id);
  const [{ data: owners, error: ownersError }, { data: members, error: membersError }, { data: roleSkills, error: roleSkillsError }] = await Promise.all([
    ownerIds.length ? supabase.from("profiles").select("id,full_name,avatar_url,direction,desired_role,status").in("id", ownerIds) : Promise.resolve({ data: [], error: null }),
    projectIds.length ? supabase.from("project_members").select("project_id,role_id,member_type").in("project_id", projectIds) : Promise.resolve({ data: [], error: null }),
    roleIds.length ? supabase.from("project_role_skills").select("role_id,skill_id").in("role_id", roleIds) : Promise.resolve({ data: [], error: null }),
  ]);
  if (rolesError || ownersError || membersError || roleSkillsError) return <PageError fullName={user.email ?? "Участник"} message="Не удалось загрузить состав проектов. Обновите страницу." />;
  const safeRoleRows = roleRows ?? [];
  const safeOwners = owners ?? [];
  const safeMembers = members ?? [];
  const safeRoleSkills = roleSkills ?? [];

  const skillsById = new Map(skillRows.map((skill) => [skill.id, skill]));
  const visibleProjects = projects.filter((project) => {
    const projectRoleIds = safeRoleRows.filter((role) => role.project_id === project.id).map((role) => role.id);
    return !skillId || safeRoleSkills.some((row) => projectRoleIds.includes(row.role_id) && row.skill_id === skillId);
  });

  return (
    <ProjectsShell fullName={user.user_metadata.full_name ?? user.email ?? "Участник"} activePath="/projects">
      <Header view={view} query={query} />
        <SearchForm query={query} view={view} stage={stage} skillId={skillId} skills={skillRows} />
      {visibleProjects.length === 0 ? <EmptyState title={query || stage || skillId ? "По этим условиям проектов нет" : "Пока нет проектов"} detail={query || stage || skillId ? "Измени запрос или фильтры либо сбрось их." : "Опубликуй проект, чтобы найти участников для команды."} action={query || stage || skillId ? <Link href="/projects" prefetch={true} className="action-link mt-4 inline-flex min-h-10 items-center gap-2 rounded-lg border border-border bg-surface-raised px-3 text-sm font-medium hover:border-border-strong hover:bg-surface">Сбросить фильтры <ArrowRight size={15} /></Link> : routeReady["/projects/new"] ? <Link href="/projects/new" prefetch={true} className="action-link mt-4 inline-flex min-h-10 items-center gap-2 rounded-lg bg-accent px-3 text-sm font-semibold text-accent-foreground hover:bg-accent-hover">Создать проект <ArrowRight size={15} /></Link> : undefined} /> : (
        <div className="project-list-grid grid gap-4 xl:grid-cols-2">
          {visibleProjects.map((project) => {
            const owner = safeOwners.find((profile) => profile.id === project.owner_id);
            const roles = safeRoleRows.filter((role) => role.project_id === project.id).filter((role) => !skillId || safeRoleSkills.some((row) => row.role_id === role.id && row.skill_id === skillId));
            const openRoles = roles.filter((role) => role.is_open);
            const memberCount = safeMembers.filter((member) => member.project_id === project.id).length;
            return (
              <Link key={project.id} href={`/projects/${project.id}`} className="panel-card-link rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-4 focus-visible:ring-offset-background">
                <Card interactive className="project-list-card h-full p-5 sm:p-6">
                  <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="font-mono text-xs text-muted">{projectStageLabels[project.stage]} · {project.status === "open" ? "Набор открыт" : "Набор закрыт"}</p><h2 className="mt-2 font-display text-lg font-medium tracking-tight">{project.title}</h2></div><span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface-sunken px-2.5 py-1 font-mono text-xs text-muted"><UsersRound size={13} /> {memberCount}</span></div>
                  {project.tagline && <p className="mt-2 text-sm leading-6 text-muted">{project.tagline}</p>}
                  <p className="mt-4 text-xs text-muted">Автор: {owner?.full_name || "Участник SkillSync"}</p>
                  {openRoles.length > 0 ? <div className="mt-4 flex flex-wrap gap-2">{openRoles.slice(0, 4).map((role) => {
                    const tags = safeRoleSkills.filter((row) => row.role_id === role.id).map((row) => skillsById.get(row.skill_id)).filter((skill): skill is SkillRow => Boolean(skill)).slice(0, 3);
                    return <span key={role.id} className="rounded-lg border border-border bg-surface-raised px-2.5 py-1.5 font-mono text-xs text-foreground">{role.title}{tags.length > 0 && <span className="ml-2 text-muted">· {tags.map((tag) => tag.name).join(", ")}</span>}</span>;
                  })}</div> : <p className="mt-4 text-sm text-muted">Открытых ролей пока нет.</p>}
                  <span className="interactive-cta mt-5 inline-flex items-center gap-2 text-sm font-medium text-muted">Открыть проект <ArrowUpRight size={15} /></span>
                </Card>
              </Link>
            );
          })}
        </div>
      )}
    </ProjectsShell>
  );
}

function ProjectsShell({ fullName, activePath, children }: { fullName: string; activePath: string; children: React.ReactNode }) {
  return <div className="min-h-screen bg-background"><Navigation fullName={fullName} avatarUrl={null} activePath={activePath} /><main className="mx-auto max-w-6xl px-5 py-8 pb-32 sm:px-8 workspace-main lg:px-12 lg:py-10 lg:pb-14"><div className="workspace-content">{children}</div></main></div>;
}

function Header({ view, query }: { view: string; query: string }) {
  return <>
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div><p className="font-mono text-xs text-accent">Каталог проектов и участников</p><h1 className="mt-2 font-display text-3xl font-semibold tracking-tight sm:text-4xl">Проект для тебя. Люди для команды.</h1><p className="mt-2 max-w-2xl text-sm text-muted">Открытые роли, нужные навыки и участники — ищи по делу и переходи к отклику.</p></div>
      <Link href="/projects/new" prefetch={true} className="action-link inline-flex min-h-11 items-center gap-2 rounded-xl bg-accent px-4 text-sm font-semibold text-accent-foreground hover:bg-accent-hover">Создать проект <ArrowRight size={16} /></Link>
    </div>
    <div className="mb-5 flex gap-2 border-b border-border">
      {[["projects", "Проекты"], ["people", "Участники"]].map(([value, label]) => <Link key={value} href={queryLink(value, query)} prefetch={true} aria-current={view === value ? "page" : undefined} className={`workspace-tab relative -mb-px border-b-2 px-3 py-3 text-sm ${view === value ? "border-accent text-foreground" : "border-transparent text-muted hover:text-foreground"}`}>{label}<LinkPendingIndicator /></Link>)}
    </div>
  </>;
}

function SearchForm({ query, view, stage, skillId, skills }: { query: string; view: string; stage: ProjectStage | ""; skillId: number | null; skills: SkillRow[] }) {
  const activeFilterCount = Number(Boolean(query)) + Number(Boolean(stage)) + Number(skillId !== null);
  const resetHref = view === "people" ? "/projects?view=people" : "/projects";
  return (
    <form action="/projects" className={`mb-7 grid gap-3 rounded-2xl border border-border bg-surface p-4 sm:items-end ${view === "people" ? "sm:grid-cols-[minmax(0,1fr)_220px_auto]" : "sm:grid-cols-[minmax(0,1fr)_180px_200px_auto]"}`}>
      <input type="hidden" name="view" value={view} />
      <div className="flex flex-wrap items-center justify-between gap-3 sm:col-span-full">
        <p className="text-sm text-muted">Активных фильтров: <span className="font-medium text-foreground">{activeFilterCount}</span></p>
        {activeFilterCount > 0 && <Link href={resetHref} prefetch={true} className="action-link inline-flex min-h-10 items-center rounded-lg border border-border bg-surface-raised px-3 text-sm font-medium hover:border-border-strong hover:bg-surface">Сбросить фильтры</Link>}
      </div>
      <label className="block text-sm text-muted">Поиск<input name="q" defaultValue={query} placeholder={view === "people" ? "Имя, роль или направление" : "Название или описание проекта"} className="mt-2 min-h-11 w-full rounded-xl border border-border bg-surface-sunken px-3 text-sm text-foreground placeholder:text-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent" /><span className="interface-hint mt-1 block text-xs text-muted">Нажми /, чтобы перейти к поиску</span></label>
      {view === "projects" && <label className="block text-sm text-muted">Этап проекта<select name="stage" defaultValue={stage} className="mt-2 min-h-11 w-full rounded-xl border border-border bg-surface-sunken px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"><option value="">Все этапы</option>{stages.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>}
      <label className="block text-sm text-muted">Навык<select name="skill" defaultValue={skillId ?? ""} className="mt-2 min-h-11 w-full rounded-xl border border-border bg-surface-sunken px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"><option value="">Любой навык</option>{skills.map((skill) => <option key={skill.id} value={skill.id}>{skill.name}</option>)}</select></label>
      <button className="action-link inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-border bg-surface-raised px-4 text-sm font-medium hover:border-border-strong hover:bg-surface"><Search size={15} /> Найти</button>
    </form>
  );
}

function EmptyState({ title, detail, action }: { title: string; detail: string; action?: React.ReactNode }) {
  return <Card className="px-6 py-12 text-center"><h2 className="font-display text-lg font-medium">{title}</h2><p className="mx-auto mt-2 max-w-md text-sm leading-6 text-muted">{detail}</p>{action}</Card>;
}

function PageError({ fullName, message }: { fullName: string; message: string }) {
  return <div className="min-h-screen bg-background"><Navigation fullName={fullName} avatarUrl={null} activePath="/projects" /><main className="mx-auto max-w-4xl px-5 py-12 workspace-main lg:px-12"><div role="alert" className="rounded-2xl border border-danger/30 bg-danger/10 p-6 text-sm leading-6 text-danger-soft">{message}</div></main></div>;
}

import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { Navigation } from "@/components/layout/navigation";
import { CopyProfileLink } from "@/components/layout/copy-profile-link";
import { Card } from "@/components/ui/card";
import { createClient } from "@/lib/supabase/server";
import { projectActions, routeReady } from "@/lib/navigation";
import { profileStatusLabels } from "@/lib/profile";

type ProfileSkillJoin = { level: number; skills: { id: number; name: string } | null };

export default async function HomePage() {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) redirect("/auth");

  const skillQuery = supabase
    .from("profile_skills")
    .select("level, skills(id,name)" as never)
    .eq("profile_id", user.id)
    .order("level", { ascending: false })
    .order("name", { referencedTable: "skills", ascending: true })
    .returns<ProfileSkillJoin[]>();

  const [{ data: profile, error: profileError }, { data: skillRows, error: skillsError }] = await Promise.all([
    supabase.from("profiles").select("full_name,avatar_url,desired_role,direction,status").eq("id", user.id).maybeSingle(),
    skillQuery,
  ]);

  if (profileError || skillsError || !profile) {
    return (
      <div className="min-h-screen bg-background">
        <Navigation fullName={user.email ?? "Участник"} avatarUrl={null} activePath="/" />
        <main className="mx-auto max-w-5xl px-5 py-12 workspace-main lg:px-12">
          <div role="alert" className="rounded-2xl border border-danger/30 bg-danger/10 p-6 text-sm leading-6 text-danger-soft">Не удалось загрузить сводку профиля. Обновите страницу, чтобы попробовать снова.</div>
        </main>
      </div>
    );
  }

  const firstName = profile.full_name.trim().split(/\s+/)[0] || profile.full_name;
  const directions = profile.direction.split(",").map((item) => item.trim()).filter(Boolean).slice(0, 3);
  const skills = skillRows.flatMap((row) => row.skills?.name ? [{ id: row.skills.id, name: row.skills.name, level: row.level }] : []);
  const visibleSkills = skills.slice(0, 6);
  const remainingSkills = Math.max(0, skills.length - visibleSkills.length);

  return (
    <div className="min-h-screen bg-background">
      <Navigation fullName={profile.full_name} avatarUrl={profile.avatar_url} activePath="/" />
      <main className="relative min-h-[calc(100vh-64px)] overflow-hidden workspace-main lg:min-h-screen">
        <div aria-hidden="true" className="workspace-dots pointer-events-none absolute inset-x-0 top-0 h-[620px]" />
        <div className="workspace-content relative mx-auto max-w-6xl px-5 py-8 pb-32 sm:px-8 lg:px-12 lg:py-10 lg:pb-14">
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-stretch">
            <div className="home-hero-panel relative flex flex-col justify-center overflow-hidden rounded-[24px] border border-border bg-surface/80 p-6 sm:min-h-[330px] sm:p-8 lg:p-10">
              <div aria-hidden="true" className="home-hero-orbit pointer-events-none absolute -right-16 -top-28 size-72 rounded-full" />
              <p className="relative mb-5 inline-flex w-fit items-center gap-2 rounded-full border border-accent/20 bg-accent/5 px-3 py-1.5 font-mono text-xs text-accent"><span className="size-1.5 rounded-full bg-accent" />Проекты по ролям и навыкам</p>
              <h1 className="relative max-w-3xl font-display text-3xl font-semibold leading-[1.2] tracking-[-0.045em] sm:text-4xl xl:text-[2.75rem]">Привет, {firstName}.<br /><span className="text-accent">Пора найти свою команду.</span></h1>
              <p className="relative mt-4 max-w-2xl text-base leading-7 text-muted sm:text-lg">
                Открытые роли и навыки — в одном месте. Выбирай проект под свой опыт или публикуй задачу и собирай команду.
              </p>
              <div className="relative mt-7 flex flex-wrap gap-3">
                <Link href="/projects" prefetch={true} className="action-link inline-flex min-h-12 items-center gap-2 rounded-xl bg-accent px-5 text-sm font-semibold text-accent-foreground shadow-[0_8px_28px_rgba(212,255,58,0.14)] hover:bg-accent-hover">Открыть проекты <ArrowRight size={17} /></Link>
                <Link href="/projects/new" prefetch={true} className="action-link inline-flex min-h-12 items-center gap-2 rounded-xl border border-border-strong bg-surface-raised px-5 text-sm font-semibold text-foreground hover:border-accent/50 hover:bg-surface">Опубликовать проект</Link>
                <CopyProfileLink />
              </div>
            </div>

            <Card className="workspace-status-card p-5 sm:p-6">
              <div className="mb-5 flex items-center justify-between gap-3">
                <p className="font-mono text-xs text-muted">МОЙ ПРОФИЛЬ</p>
                {routeReady["/profile"] && <Link href="/profile" prefetch={true} className="profile-filter-link rounded-lg border border-border bg-surface-sunken px-3 py-2 text-sm font-medium">Настроить <ArrowRight size={14} className="ml-1 inline" /></Link>}
              </div>
              <div className="cascade-item flex items-center gap-3" style={{ animationDelay: "0ms" }}>
                <span className={`status-pulse status-pulse-${profile.status} size-2.5 rounded-full`} aria-hidden="true" />
                {routeReady["/profile"] ? <Link href="/profile" prefetch={true} aria-label={`Изменить статус профиля: ${profileStatusLabels[profile.status]}`} className="profile-filter-link rounded-full border border-accent/30 bg-accent/10 px-3 py-1.5 text-sm font-semibold text-accent">{profileStatusLabels[profile.status]}</Link> : <span className="text-sm font-medium">{profileStatusLabels[profile.status]}</span>}
              </div>
              {(profile.desired_role || skills.length > 0 || directions.length > 0) && (
                <div className="mt-4 divide-y divide-border border-t border-border">
                  {profile.desired_role && (
                    <div className="cascade-item flex items-center justify-between gap-4 py-3" style={{ animationDelay: "40ms" }}>
                      <span className="text-sm text-muted">Основная роль</span>
                      {routeReady["/projects"] ? <Link href={`/projects?view=people&q=${encodeURIComponent(profile.desired_role)}`} prefetch="auto" className="profile-filter-link text-right text-sm font-medium">{profile.desired_role}</Link> : <span className="text-right text-sm font-medium">{profile.desired_role}</span>}
                    </div>
                  )}
                  {skills.length > 0 && (
                    <div className="py-3">
                      <p className="mb-2 text-sm text-muted">Навыки</p>
                      <div className="flex flex-wrap gap-2">
                        {visibleSkills.map((skill, index) => (
                          <Link key={`${skill.name}-${index}`} href={`/projects?view=people&skill=${skill.id}`} prefetch="auto" aria-label={`Найти участников с навыком ${skill.name}`} className="profile-filter-link cascade-item inline-flex items-center gap-2 rounded-lg border border-match/30 bg-match/10 px-2.5 py-1.5 text-xs text-match-soft" style={{ animationDelay: `${Math.min(index + 2, 7) * 40}ms` }}>
                            <span>{skill.name}</span>
                            <span className="flex gap-0.5" aria-hidden="true">{[1, 2, 3, 4, 5].map((point) => <span key={point} className={`size-1 rounded-full ${point <= skill.level ? "bg-match" : "bg-border"}`} />)}</span>
                            <span className="sr-only">Уровень {skill.level} из 5</span>
                          </Link>
                        ))}
                        {remainingSkills > 0 && <span className="inline-flex items-center rounded-lg border border-border bg-surface-sunken px-2.5 py-1.5 text-xs text-muted">ещё {remainingSkills}</span>}
                      </div>
                    </div>
                  )}
                  {directions.length > 0 && (
                    <div className="py-3">
                      <p className="mb-2 text-sm text-muted">Направления</p>
                      <div className="flex flex-wrap gap-2">
                        {directions.map((direction) => routeReady["/projects"] ? <Link key={direction} href={`/projects?view=people&q=${encodeURIComponent(direction)}`} prefetch="auto" className="profile-filter-link rounded-lg border border-border bg-surface-sunken px-2.5 py-1.5 text-xs text-muted">{direction}</Link> : <span key={direction} className="rounded-lg border border-border bg-surface-sunken px-2.5 py-1.5 text-xs text-muted">{direction}</span>)}
                      </div>
                    </div>
                  )}
                </div>
              )}
              {!profile.desired_role && skills.length === 0 && directions.length === 0 && (
                <div className="mt-4 rounded-xl border border-border bg-surface-sunken p-4">
                  <p className="text-sm font-medium">Добавь роль и навыки</p>
                  <p className="mt-1 text-sm leading-6 text-muted">Так участникам будет понятнее, чем ты можешь помочь проекту.</p>
                  {routeReady["/profile"] && <Link href="/profile" prefetch={true} className="action-link mt-3 inline-flex min-h-10 items-center gap-2 rounded-lg border border-border bg-surface-raised px-3 text-sm font-medium hover:border-accent/40">Настроить профиль <ArrowRight size={15} /></Link>}
                </div>
              )}
              <div className="mt-3 border-t border-border pt-4">
                {routeReady["/projects"] && <Link href="/projects?view=people" prefetch={true} className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-border bg-surface-raised px-3 text-sm font-medium text-foreground transition-colors hover:border-accent/40 hover:text-accent">Найти участников <ArrowRight size={15} /></Link>}
              </div>
            </Card>
          </div>

          <section aria-label="Принципы SkillSync" className="home-definitions mt-8 grid overflow-hidden rounded-2xl border border-border bg-surface/70 sm:grid-cols-2">
            <article className="border-b border-border p-5 sm:border-b-0 sm:border-r sm:p-6">
              <p className="font-mono text-xs text-muted">01 / ПРОЕКТ</p>
              <h2 className="mt-3 font-display text-lg font-medium tracking-tight">Роли задают задачу</h2>
              <p className="mt-2 max-w-md text-sm leading-6 text-muted">Видно, кого ищет команда, какие навыки нужны и сколько мест открыто.</p>
            </article>
            <article className="p-5 sm:p-6">
              <p className="font-mono text-xs text-muted">02 / УЧАСТНИК</p>
              <h2 className="mt-3 font-display text-lg font-medium tracking-tight">Навыки показывают вклад</h2>
              <p className="mt-2 max-w-md text-sm leading-6 text-muted">Профиль помогает выбрать проект по своей роли, опыту и интересам.</p>
            </article>
          </section>

          <section className="mt-10" aria-labelledby="start-heading">
            <h2 id="start-heading" className="mb-4 font-display text-lg font-medium">С чего начать</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              {projectActions.map((action, index) => {
                const Icon = action.icon;
                const cardContent = (
                  <>
                    <span className={`home-action-card-icon mb-5 grid size-11 place-items-center rounded-xl border ${index === 0 ? "home-action-card-icon-lime" : "home-action-card-icon-violet"}`}><Icon size={19} /></span>
                    <h3 className="font-semibold">{action.title}</h3>
                    <p className="mt-2 text-sm leading-6 text-muted">{action.description}</p>
                    <span className="interactive-cta mt-auto inline-flex items-center gap-2 pt-6 text-sm font-medium text-muted">{action.cta}<span aria-hidden="true" className="editorial-arrow font-mono text-base">↗</span></span>
                  </>
                );

                return (
                  <Link key={action.href} href={action.href} prefetch={routeReady[action.href]} className="panel-card-link group block h-full rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-4 focus-visible:ring-offset-background">
                    <Card interactive className="home-action-card flex min-h-[200px] h-full flex-col p-5" style={{ animationDelay: `${index * 45}ms` }}>{cardContent}</Card>
                  </Link>
                );
              })}
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}

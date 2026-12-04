import Image from "next/image";
import { redirect } from "next/navigation";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Code2, Compass, Globe2, Layers3, UserRound } from "lucide-react";
import { Navigation } from "@/components/layout/navigation";
import { Card } from "@/components/ui/card";
import { ProfileEditor } from "@/app/profile/profile-editor";
import { InterfacePreferences } from "@/components/layout/interface-preferences";
import { createClient } from "@/lib/supabase/server";
import { profileInitials, profileStatusLabels } from "@/lib/profile";
import { routeReady } from "@/lib/navigation";
import type { Profile } from "@/types/domain";

const statusColors = {
  looking_for_team: "border-match/30 bg-match/10 text-match-soft",
  building_project: "border-border-strong bg-surface-raised text-foreground",
  open_to_offers: "border-success/30 bg-success/10 text-success",
} as const;

export default async function ProfilePage() {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) redirect("/auth");

  const [profileResult, profileSkillsResult, skillsResult, membershipsResult] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", user.id).maybeSingle(),
    supabase.from("profile_skills").select("skill_id,level").eq("profile_id", user.id),
    supabase.from("skills").select("id,name,slug,category").order("category").order("name"),
    supabase.from("project_members").select("project_id").eq("profile_id", user.id),
  ]);
  const { data: profileData, error: profileError } = profileResult;
  if (profileError || !profileData) {
    return (
      <div className="min-h-screen bg-background">
        <Navigation fullName={user.email ?? "Участник"} avatarUrl={null} activePath="/profile" />
        <main className="mx-auto max-w-4xl px-5 py-12 pb-32 workspace-main lg:px-12 lg:pb-12">
          <div role="alert" className="rounded-2xl border border-danger/30 bg-danger/10 p-6 text-sm leading-6 text-danger-soft">Не удалось загрузить профиль. Обновите страницу или проверьте подключение к Supabase.</div>
        </main>
      </div>
    );
  }

  const profile: Profile = profileData;
  const { data: profileSkillsData, error: profileSkillsError } = profileSkillsResult;
  if (profileSkillsError) {
    return (
      <div className="min-h-screen bg-background">
        <Navigation fullName={profile.full_name} avatarUrl={profile.avatar_url} activePath="/profile" />
        <main className="mx-auto max-w-4xl px-5 py-12 pb-32 workspace-main lg:px-12 lg:pb-12">
          <div role="alert" className="rounded-2xl border border-danger/30 bg-danger/10 p-6 text-sm leading-6 text-danger-soft">Не удалось загрузить навыки. Обновите страницу, чтобы попробовать снова.</div>
        </main>
      </div>
    );
  }

  const { data: skillRows, error: skillsError } = skillsResult;
  if (skillsError) {
    return (
      <div className="min-h-screen bg-background">
        <Navigation fullName={profile.full_name} avatarUrl={profile.avatar_url} activePath="/profile" />
        <main className="mx-auto max-w-4xl px-5 py-12 pb-32 workspace-main lg:px-12 lg:pb-12">
          <div role="alert" className="rounded-2xl border border-danger/30 bg-danger/10 p-6 text-sm leading-6 text-danger-soft">Не удалось загрузить справочник навыков. Обновите страницу, чтобы попробовать снова.</div>
        </main>
      </div>
    );
  }

  const { data: memberships, error: membershipError } = membershipsResult;
  if (membershipError) {
    return (
      <div className="min-h-screen bg-background">
        <Navigation fullName={profile.full_name} avatarUrl={profile.avatar_url} activePath="/profile" />
        <main className="mx-auto max-w-4xl px-5 py-12 pb-32 workspace-main lg:px-12 lg:pb-12">
          <div role="alert" className="rounded-2xl border border-danger/30 bg-danger/10 p-6 text-sm leading-6 text-danger-soft">Не удалось загрузить список команд. Обновите страницу, чтобы попробовать снова.</div>
        </main>
      </div>
    );
  }

  const directionItems = profile.direction.split(",").map((item) => item.trim()).filter(Boolean);
  const skillById = new Map(skillRows.map((skill) => [skill.id, skill]));

  return (
    <div className="min-h-screen bg-background">
      <Navigation fullName={profile.full_name} avatarUrl={profile.avatar_url} activePath="/profile" />
      <main className="mx-auto max-w-5xl px-5 py-8 pb-32 sm:px-8 workspace-main lg:px-12 lg:py-12 lg:pb-12">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="mt-2 font-display text-2xl font-semibold tracking-tight sm:text-3xl">Мой профиль</h1>
          </div>
          <ProfileEditor profile={profile} skills={skillRows} selectedSkills={profileSkillsData} />
        </div>

        <Card className="profile-overview-card overflow-hidden">
          <div className="h-32 bg-[radial-gradient(ellipse_at_18%_0%,rgba(212,255,58,0.12),transparent_55%),linear-gradient(115deg,#18181b,#111113)] sm:h-40" />
          <div className="px-5 pb-6 sm:px-8 sm:pb-8">
            <div className="-mt-12 flex flex-wrap items-end justify-between gap-4 sm:-mt-14">
              <div className="grid size-24 place-items-center rounded-[26px] border-4 border-surface bg-gradient-to-br from-accent/50 via-[#5543a3] to-match font-display text-2xl font-semibold text-white shadow-[0_10px_40px_rgba(124,92,255,0.22)] sm:size-28">
                {profile.avatar_url ? <Image src={profile.avatar_url} alt="Аватар профиля" width={112} height={112} unoptimized className="size-full rounded-[22px] object-cover" /> : profileInitials(profile.full_name)}
              </div>
              <span className={`mb-1 rounded-full border px-3 py-1.5 font-mono text-xs font-medium ${statusColors[profile.status]}`}>{profileStatusLabels[profile.status]}</span>
            </div>
            <div className="mt-5 grid gap-8 lg:grid-cols-[1fr_260px]">
              <div>
                <h2 className="font-display text-2xl font-semibold tracking-tight">{profile.full_name}</h2>
                {profile.username && <p className="mt-1 font-mono text-xs text-muted">@{profile.username}</p>}
                <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
                  <span className="rounded-lg border border-match/30 bg-match/10 px-2.5 py-1 font-mono text-sm text-match-soft">{profile.desired_role}</span>
                  {directionItems.length > 0 && <span className="inline-flex items-center gap-1 text-muted"><Compass size={14} /> {directionItems.join(" · ")}</span>}
                </div>
                {profile.bio ? <p className="mt-5 max-w-2xl break-words whitespace-pre-wrap text-sm leading-7 text-muted">{profile.bio}</p> : <p className="mt-5 text-sm text-muted">Добавь пару строк о своих интересах и задачах.</p>}
              </div>
              <div className="space-y-2">
                <p className="mb-3 text-sm font-medium text-muted">На связи</p>
                {profile.username && <div className="flex items-center gap-2 rounded-xl border border-border bg-surface-sunken px-3 py-2.5 text-sm"><UserRound size={15} className="text-muted" /><span className="truncate">@{profile.username}</span></div>}
                {profile.github_url && <a href={profile.github_url} target="_blank" rel="noreferrer" className="flex items-center gap-2 rounded-xl border border-border bg-surface-sunken px-3 py-2.5 text-sm text-muted hover:text-foreground"><Code2 size={15} /> GitHub <ArrowUpRight size={13} className="ml-auto" /></a>}
                {profile.portfolio_url && <a href={profile.portfolio_url} target="_blank" rel="noreferrer" className="flex items-center gap-2 rounded-xl border border-border bg-surface-sunken px-3 py-2.5 text-sm text-muted hover:text-foreground"><Globe2 size={15} /> Портфолио <ArrowUpRight size={13} className="ml-auto" /></a>}
                {!profile.username && !profile.github_url && !profile.portfolio_url && <p className="text-xs leading-5 text-muted">Добавь никнейм или ссылку для связи.</p>}
              </div>
            </div>
          </div>
        </Card>

        <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_0.85fr]">
          <Card className="profile-overview-card p-5 sm:p-6">
            <div className="mb-5 flex items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-base font-medium">Мои навыки</h2>
                <p className="mt-1 font-mono text-xs text-muted">{profileSkillsData.length} навыков в профиле</p>
              </div>
            </div>
            {profileSkillsData.length === 0 ? (
              <p className="rounded-xl border border-border bg-surface-sunken p-4 text-sm text-muted">Добавь навыки в профиль, чтобы участники могли найти тебя по стеку.</p>
            ) : (
              <div className="space-y-3">
                {profileSkillsData.map(({ skill_id, level }) => {
                  const skill = skillById.get(skill_id);
                  if (!skill) return null;
                  return (
                    <div key={skill_id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface-sunken px-3 py-2.5">
                      <div>
                        <p className="text-sm font-medium">{skill.name}</p>
                        <p className="mt-0.5 font-mono text-xs text-muted">{skill.category}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <div aria-label={`Уровень ${level} из 5`} className="flex gap-1">{[1, 2, 3, 4, 5].map((dot) => <span key={dot} className={`size-1.5 rounded-full ${dot <= level ? "bg-match" : "bg-border-strong"}`} />)}</div>
                        <span className="font-mono text-xs text-match-soft">{level}/5</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>

          <Card className="profile-overview-card p-5 sm:p-6">
            <div className="mb-5 flex items-center justify-between">
              <div>
                <h2 className="font-display text-base font-medium">Мои команды</h2>
                <p className="mt-1 text-xs text-muted">Участие в проектах</p>
              </div>
              <Layers3 size={18} className="text-muted" />
            </div>
            {memberships.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border bg-surface-sunken px-4 py-8 text-center">
                <div className="mx-auto grid size-10 place-items-center rounded-xl bg-surface-raised text-muted"><Layers3 size={18} /></div>
                <p className="mt-3 text-sm font-medium">Ты пока не состоишь в командах</p>
                <p className="mx-auto mt-1 max-w-56 text-xs leading-5 text-muted">Найди проект, к которому хочешь присоединиться.</p>
                {routeReady["/projects"] && <Link href="/projects" className="action-link mx-auto mt-4 inline-flex min-h-10 items-center gap-2 rounded-lg border border-border bg-surface-raised px-3 text-sm font-medium text-foreground hover:border-border-strong hover:bg-surface">Найти команду <ArrowRight size={15} /></Link>}
              </div>
            ) : (
              <div className="rounded-xl border border-border bg-surface-sunken p-4">
                <p className="text-sm font-medium">Ты участвуешь в {memberships.length} проектах</p>
                <p className="mt-1 text-sm leading-5 text-muted">Открой раздел «Команды», чтобы посмотреть проекты и участников.</p>
                {routeReady["/projects"] && <Link href="/projects" prefetch={true} className="action-link mt-4 inline-flex min-h-10 items-center gap-2 rounded-lg border border-border bg-surface-raised px-3 text-sm font-medium hover:border-border-strong hover:bg-surface">Открыть команды <ArrowRight size={15} /></Link>}
              </div>
            )}
          </Card>
        </div>
        <InterfacePreferences />
      </main>
    </div>
  );
}

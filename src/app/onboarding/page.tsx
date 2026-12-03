import Link from "next/link";
import { redirect } from "next/navigation";
import { AlertCircle } from "lucide-react";
import { Navigation } from "@/components/layout/navigation";
import { ProfileForm } from "@/components/profile/profile-form";
import { createClient } from "@/lib/supabase/server";
import { isOnboardingComplete } from "@/lib/profile";

export default async function OnboardingPage() {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) redirect("/auth");

  const [profileResult, skillsResult, profileSkillsResult] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", user.id).maybeSingle(),
    supabase.from("skills").select("id,name,slug,category").order("category").order("name"),
    supabase.from("profile_skills").select("skill_id,level").eq("profile_id", user.id),
  ]);

  if (profileResult.error || skillsResult.error || profileSkillsResult.error) {
    return (
      <div className="min-h-screen bg-background">
        <Navigation fullName={user.user_metadata.full_name ?? user.email ?? "Участник"} avatarUrl={null} activePath="/onboarding" />
        <main className="mx-auto max-w-3xl px-5 py-16 pb-32 workspace-main lg:px-10 lg:pb-16">
          <div className="rounded-2xl border border-danger/30 bg-danger/10 p-6">
            <AlertCircle className="mb-3 text-danger" />
            <h1 className="font-display text-xl">Не удалось загрузить профиль</h1>
            <p className="mt-2 text-sm leading-6 text-muted">Проверь подключение и права доступа в Supabase, затем попробуй обновить страницу.</p>
            <Link href="/onboarding" className="mt-4 inline-flex rounded-lg bg-surface-raised px-4 py-2 text-sm">Повторить загрузку</Link>
          </div>
        </main>
      </div>
    );
  }

  if (!profileResult.data) {
    return (
      <div className="min-h-screen bg-background">
        <main className="mx-auto max-w-3xl px-5 py-16 pb-32">
          <div className="rounded-2xl border border-warning/30 bg-warning/10 p-6">
            <h1 className="font-display text-xl">Профиль ещё не создан</h1>
            <p className="mt-2 text-sm leading-6 text-muted">Профиль создаётся автоматически при регистрации. Проверь триггер `handle_new_user()` в Supabase.</p>
          </div>
        </main>
      </div>
    );
  }

  if (isOnboardingComplete(profileResult.data, profileSkillsResult.data.length)) redirect("/");

  const profile = {
    ...profileResult.data,
    full_name: profileResult.data.full_name || String(user.user_metadata.full_name ?? ""),
  };

  return (
    <div className="min-h-screen bg-background">
      <Navigation fullName={profile.full_name || user.email || "Участник"} avatarUrl={profile.avatar_url} activePath="/onboarding" />
      <main className="mx-auto max-w-4xl px-5 py-8 pb-32 sm:px-8 workspace-main lg:px-12 lg:py-12 lg:pb-12">
        <ProfileForm profile={profile} skills={skillsResult.data} selectedSkills={profileSkillsResult.data} mode="onboarding" />
      </main>
    </div>
  );
}

import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Navigation } from "@/components/layout/navigation";
import { ProjectCreationForm } from "@/app/projects/new/project-creation-form";
import { createClient } from "@/lib/supabase/server";
type Props = { searchParams: Promise<{ error?: string }> };

const errorMessages: Record<string, string> = {
  title: "Название должно содержать от 3 до 100 символов.",
  description: "Проверьте длину слогана и описания.",
  stage: "Выберите этап проекта.",
  role: "Название роли должно содержать от 2 до 80 символов, описание — не более 500.",
  slots: "Укажите от 1 до 20 мест для роли.",
  skills: "В списке выбранных навыков есть неизвестный навык. Обновите страницу.",
  save: "Не удалось сохранить проект. Проверьте данные и попробуйте ещё раз.",
};

export default async function NewProjectPage({ searchParams }: Props) {
  const [{ error: errorCode }, supabase] = await Promise.all([searchParams, createClient()]);
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) redirect("/auth");
  const { data: skills, error } = await supabase.from("skills").select("id,name,category").order("category").order("name");
  const name = user.user_metadata.full_name ?? user.email ?? "Участник";

  return (
    <div className="min-h-screen bg-background">
      <Navigation fullName={name} avatarUrl={null} activePath="/projects" />
      <main className="mx-auto max-w-4xl px-5 py-8 pb-32 sm:px-8 workspace-main lg:px-12 lg:py-10 lg:pb-14">
        <Link href="/projects" className="mb-6 inline-flex items-center gap-2 text-sm text-muted transition-colors hover:text-foreground"><ArrowLeft size={15} /> К проектам</Link>
        <div className="mb-6"><p className="font-mono text-xs text-accent">Новый проект</p><h1 className="mt-2 font-display text-2xl font-semibold">Расскажи о проекте</h1><p className="mt-2 text-sm text-muted">Опиши идею и добавь роли, для которых ищешь людей.</p></div>
        {error && <p role="alert" className="mb-5 rounded-xl border border-danger/30 bg-danger/10 p-3 text-sm text-danger-soft">Не удалось загрузить список навыков. Обновите страницу.</p>}
        {!error && <ProjectCreationForm skills={skills} errorCode={errorCode} errorMessage={errorCode ? errorMessages[errorCode] : undefined} />}
      </main>
    </div>
  );
}

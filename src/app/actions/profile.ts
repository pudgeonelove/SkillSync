"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { profileStatuses } from "@/lib/profile";

export type ProfileFormState = {
  error?: string;
  success?: string;
  redirectTo?: string;
};

type SelectedSkill = { skillId: number; level: number };

function readText(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

function validateOptionalUrl(value: string, maxLength: number, label: string) {
  if (!value) return null;
  if (value.length > maxLength) throw new Error(`${label}: не более ${maxLength} символов.`);
  try {
    const url = new URL(value);
    if (url.protocol !== "http:" && url.protocol !== "https:") throw new Error();
  } catch {
    throw new Error(`${label}: укажите ссылку, начинающуюся с http:// или https://.`);
  }
  return value;
}

function parseSkills(raw: string, requireAtLeastOne: boolean): SelectedSkill[] {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error("Не удалось прочитать выбранные навыки. Обновите страницу и попробуйте снова.");
  }

  if (!Array.isArray(parsed) || (requireAtLeastOne && parsed.length === 0)) {
    throw new Error("Выберите хотя бы один навык.");
  }

  const selected = parsed as Array<{ skillId?: unknown; level?: unknown }>;
  const seen = new Set<number>();
  const result: SelectedSkill[] = [];
  for (const skill of selected) {
    if (!Number.isInteger(skill.skillId) || !Number.isInteger(skill.level)) {
      throw new Error("Проверьте выбранные навыки и их уровни.");
    }
    const skillId = skill.skillId as number;
    const level = skill.level as number;
    if (skillId < 1 || level < 1 || level > 5 || seen.has(skillId)) {
      throw new Error("Уровень каждого навыка должен быть от 1 до 5.");
    }
    seen.add(skillId);
    result.push({ skillId, level });
  }
  return result;
}

export async function saveProfileAction(
  _previousState: ProfileFormState,
  formData: FormData
): Promise<ProfileFormState> {
  const fullName = readText(formData, "full_name");
  const username = readText(formData, "username").toLowerCase();
  const desiredRole = readText(formData, "desired_role");
  const direction = readText(formData, "direction");
  const bio = readText(formData, "bio");
  const status = readText(formData, "status");
  const formMode = readText(formData, "form_mode");

  if (!fullName || fullName.length > 100) return { error: "Имя обязательно и должно содержать не более 100 символов." };
  if (username && !/^[a-z0-9_]{3,30}$/.test(username)) return { error: "Никнейм: от 3 до 30 символов, только латинские буквы, цифры и _ ." };
  if (!desiredRole || desiredRole.length > 100) return { error: "Укажите основную роль (не более 100 символов)." };
  if (direction.length > 100) return { error: "Направление должно содержать не более 100 символов." };
  if (bio.length > 500) return { error: "Био должно содержать не более 500 символов." };
  if (!profileStatuses.includes(status as (typeof profileStatuses)[number])) return { error: "Выберите статус поиска команды." };

  let githubUrl: string | null;
  let portfolioUrl: string | null;
  let selectedSkills: SelectedSkill[];
  try {
    githubUrl = validateOptionalUrl(readText(formData, "github_url"), 200, "GitHub");
    portfolioUrl = validateOptionalUrl(readText(formData, "portfolio_url"), 200, "Портфолио");
    selectedSkills = parseSkills(readText(formData, "skill_levels"), formMode === "onboarding");
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Проверьте введённые данные." };
  }

  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return { error: "Сессия завершилась. Войдите снова." };

  const skillIds = selectedSkills.map(({ skillId }) => skillId);
  if (skillIds.length > 0) {
    const { data: validSkills, error: skillLookupError } = await supabase
      .from("skills")
      .select("id")
      .in("id", skillIds);
    if (skillLookupError) return { error: "Не удалось проверить список навыков. Обновите страницу и повторите попытку." };
    if (validSkills.length !== skillIds.length) return { error: "В списке есть недоступный навык. Обновите страницу." };
  }

  const { data: updatedProfile, error: profileError } = await supabase
    .from("profiles")
    .update({
      full_name: fullName,
      username: username || null,
      desired_role: desiredRole,
      direction,
      bio,
      status: status as (typeof profileStatuses)[number],
      github_url: githubUrl,
      portfolio_url: portfolioUrl,
    })
    .eq("id", user.id)
    .select("id")
    .maybeSingle();

  if (profileError?.code === "23505") return { error: "Этот никнейм уже занят. Выберите другой." };
  if (profileError || !updatedProfile) return { error: "Не удалось сохранить профиль. Попробуйте ещё раз." };

  const { data: existingSkills, error: existingSkillsError } = await supabase
    .from("profile_skills")
    .select("skill_id")
    .eq("profile_id", user.id);
  if (existingSkillsError) return { error: "Профиль сохранён, но список навыков загрузить не удалось. Повторите сохранение." };

  if (selectedSkills.length > 0) {
    const { error: upsertError } = await supabase
      .from("profile_skills")
      .upsert(selectedSkills.map(({ skillId, level }) => ({ profile_id: user.id, skill_id: skillId, level })), {
        onConflict: "profile_id,skill_id",
      });
    if (upsertError) return { error: "Профиль сохранён, но навыки не удалось обновить. Попробуйте ещё раз." };
  }

  const selectedIds = new Set(skillIds);
  const removedIds = existingSkills.map(({ skill_id }) => skill_id).filter((id) => !selectedIds.has(id));
  if (removedIds.length > 0) {
    const { error: deleteError } = await supabase
      .from("profile_skills")
      .delete()
      .eq("profile_id", user.id)
      .in("skill_id", removedIds);
    if (deleteError) return { error: "Профиль и новые навыки сохранены, но удалить часть старых не удалось." };
  }

  revalidatePath("/");
  revalidatePath("/profile");
  revalidatePath("/onboarding");

  return formMode === "onboarding"
    ? { success: "Профиль готов. Сейчас откроем твою страницу.", redirectTo: "/profile" }
    : { success: "Изменения сохранены." };
}

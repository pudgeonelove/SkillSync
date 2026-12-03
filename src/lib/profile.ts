import type { ProfileStatus } from "@/types/database";

export const profileStatuses: ProfileStatus[] = [
  "looking_for_team",
  "building_project",
  "open_to_offers",
];

export const profileStatusLabels: Record<ProfileStatus, string> = {
  looking_for_team: "Ищу команду",
  building_project: "Собираю команду",
  open_to_offers: "Открыт к предложениям",
};

export function isOnboardingComplete(
  profile: { full_name: string; desired_role: string } | null,
  skillCount: number
) {
  return Boolean(profile?.full_name.trim() && profile.desired_role.trim() && skillCount > 0);
}

export function profileInitials(fullName: string) {
  return fullName.trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toLocaleUpperCase("ru-RU")).join("") || "SS";
}

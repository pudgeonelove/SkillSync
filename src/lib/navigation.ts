import { Compass, FolderKanban, UserRound, UsersRound, type LucideIcon } from "lucide-react";

export type SkillSyncRoute = "/" | "/profile" | "/projects" | "/applications";

export const routeReady = {
  "/": true,
  "/profile": true,
  "/projects": true,
  "/projects/new": true,
  "/applications": true,
} as const;

export const navigationItems: Array<{ href: SkillSyncRoute; label: string; icon: LucideIcon }> = [
  { href: "/", label: "Обзор", icon: Compass },
  { href: "/projects", label: "Проекты", icon: FolderKanban },
  { href: "/applications", label: "Заявки", icon: UsersRound },
  { href: "/profile", label: "Профиль", icon: UserRound },
];

export const projectActions: Array<{
  href: "/projects" | "/projects/new";
  title: string;
  description: string;
  cta: string;
  icon: LucideIcon;
}> = [
  {
    href: "/projects",
    title: "Найти проект",
    description: "Ищи открытые роли и навыки участников.",
    cta: "Открыть проекты",
    icon: Compass,
  },
  {
    href: "/projects/new",
    title: "Опубликовать проект",
    description: "Добавь описание, роли и нужные навыки.",
    cta: "Создать проект",
    icon: FolderKanban,
  },
];

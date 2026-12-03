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
    title: "Подходящие проекты",
    description: "Смотри открытые роли и выбирай проект по своим навыкам.",
    cta: "Перейти к проектам",
    icon: Compass,
  },
  {
    href: "/projects/new",
    title: "Собрать команду",
    description: "Опиши задачу, открой роли и принимай отклики в одном месте.",
    cta: "Создать проект",
    icon: FolderKanban,
  },
];

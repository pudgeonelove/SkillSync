"use client";

import { useEffect, useSyncExternalStore } from "react";
import Link from "next/link";
import Image from "next/image";
import { PanelLeftClose, PanelLeftOpen, Plus, UserRound, Zap } from "lucide-react";
import { navigationItems, routeReady } from "@/lib/navigation";
import { cn } from "@/lib/utils";
import { SignOutButton } from "@/components/layout/sign-out-button";
import { LinkPendingIndicator } from "@/components/layout/link-pending-indicator";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { QuickGuide } from "@/components/layout/quick-guide";

type NavigationProps = { fullName: string; avatarUrl: string | null; activePath?: string };

function readSidebarPreference() {
  try {
    return typeof window !== "undefined" && window.sessionStorage.getItem("skillsync-sidebar-collapsed") === "true";
  } catch {
    return false;
  }
}

let sidebarCollapsed = readSidebarPreference();
const sidebarListeners = new Set<() => void>();

function subscribeSidebar(listener: () => void) {
  sidebarListeners.add(listener);
  return () => sidebarListeners.delete(listener);
}

function getSidebarSnapshot() {
  return sidebarCollapsed;
}

function setSidebarCollapsed(collapsed: boolean) {
  sidebarCollapsed = collapsed;
  try {
    window.sessionStorage.setItem("skillsync-sidebar-collapsed", String(collapsed));
  } catch {
    sidebarCollapsed = collapsed;
  }
  sidebarListeners.forEach((listener) => listener());
}

function initials(fullName: string) {
  return fullName.trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase()).join("") || "SS";
}

function Avatar({ fullName, avatarUrl, size = 40, className }: { fullName: string; avatarUrl: string | null; size?: 24 | 36 | 40; className?: string }) {
  return (
    <span className={cn("grid shrink-0 place-items-center overflow-hidden rounded-full bg-gradient-to-br from-accent/30 to-match/50 font-display text-xs font-semibold text-foreground", className)} style={{ width: size, height: size }}>
      {avatarUrl ? <Image src={avatarUrl} alt="" width={size} height={size} unoptimized className="size-full object-cover" /> : initials(fullName)}
    </span>
  );
}

function isActivePath(href: (typeof navigationItems)[number]["href"], activePath: string) {
  return href === "/" ? activePath === "/" : activePath === href || activePath.startsWith(`${href}/`);
}

export function Navigation({ fullName, avatarUrl, activePath = "" }: NavigationProps) {
  const isCollapsed = useSyncExternalStore(subscribeSidebar, getSidebarSnapshot, () => false);

  useEffect(() => {
    document.documentElement.style.setProperty("--sidebar-width", isCollapsed ? "76px" : "264px");
  }, [isCollapsed]);

  useEffect(() => {
    function handleKeyboardShortcuts(event: KeyboardEvent) {
      const target = event.target;
      const editing = target instanceof HTMLElement && (
        target.isContentEditable ||
        target.matches("input, textarea, select")
      );

      if (event.key === "/" && !editing && !event.metaKey && !event.ctrlKey && !event.altKey && !event.shiftKey) {
        const search = document.querySelector<HTMLInputElement>('input[name="q"], input[type="search"], input[placeholder*="Найти"]');
        if (search) {
          event.preventDefault();
          search.focus();
        }
      }

      if (event.key === "Escape") {
        document.querySelectorAll<HTMLDetailsElement>("details[open]").forEach((details) => { details.open = false; });
        document.querySelectorAll<HTMLDialogElement>("dialog[open]").forEach((dialog) => { dialog.close(); });
        window.dispatchEvent(new CustomEvent("skillsync:escape"));
      }
    }

    window.addEventListener("keydown", handleKeyboardShortcuts);
    return () => window.removeEventListener("keydown", handleKeyboardShortcuts);
  }, []);

  function toggleSidebar() {
    setSidebarCollapsed(!isCollapsed);
  }

  return (
    <>
      <header className="workspace-topbar sticky top-0 z-40 flex h-14 items-center justify-between border-b border-border bg-background/90 px-3 backdrop-blur-lg sm:px-5 lg:px-6">
        <div className="flex items-center gap-3">
          <Link href="/" prefetch={true} className="inline-flex items-center gap-2 rounded-lg font-display text-sm font-bold tracking-tight focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-background">
            <span className="grid size-8 place-items-center rounded-lg bg-accent text-accent-foreground"><Zap size={16} fill="currentColor" /></span>
            <span>SkillSync<span className="text-accent">.</span></span>
          </Link>
          <button type="button" onClick={toggleSidebar} aria-label={isCollapsed ? "Развернуть боковое меню" : "Свернуть боковое меню"} aria-expanded={!isCollapsed} aria-controls="desktop-navigation" data-tooltip={isCollapsed ? "Развернуть меню" : "Свернуть меню"} className="sidebar-toggle-button button-control relative hidden size-9 min-h-9 items-center justify-center rounded-lg border border-border bg-surface-raised text-muted hover:border-border-strong hover:bg-surface hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-background lg:inline-flex">{isCollapsed ? <PanelLeftOpen size={17} /> : <PanelLeftClose size={17} />}</button>
        </div>
        <div className="flex items-center gap-1 sm:gap-2">
          <ThemeToggle />
          <QuickGuide />
          {routeReady["/projects/new"] && <Link href="/projects/new" prefetch={true} aria-label="Создать проект" title="Создать проект" className="action-link inline-flex size-9 min-h-9 items-center justify-center gap-2 rounded-lg bg-accent px-0 text-sm font-semibold text-accent-foreground hover:bg-accent-hover sm:w-auto sm:px-3"><Plus size={17} /><span className="hidden sm:inline">Новый проект</span></Link>}
          {routeReady["/profile"] && <Link href="/profile" prefetch={true} aria-label="Открыть профиль и навыки" title="Профиль и навыки" className="action-link inline-flex size-9 min-h-9 items-center justify-center gap-2 rounded-lg border border-border bg-surface-raised px-0 text-sm font-medium text-foreground hover:border-border-strong hover:bg-surface sm:w-auto sm:px-3"><UserRound size={16} /><span className="hidden sm:inline">Профиль</span></Link>}
          <div className="ml-1 flex items-center gap-1 border-l border-border pl-2 sm:ml-2 sm:gap-2 sm:pl-3 lg:hidden">
            <span className="hidden max-w-28 truncate text-xs text-muted sm:block">{fullName}</span>
            <Avatar fullName={fullName} avatarUrl={avatarUrl} size={36} />
            <SignOutButton className="text-muted hover:text-danger" />
          </div>
        </div>
      </header>
      <aside id="desktop-navigation" data-collapsed={isCollapsed} className="desktop-sidebar fixed bottom-0 left-0 top-14 z-30 hidden border-r border-border bg-surface-sunken px-3 pb-7 pt-5 lg:flex lg:flex-col">
        <nav aria-label="Основная навигация" className="space-y-1">
          {navigationItems.map(({ href, label, icon: Icon }) => {
            const active = isActivePath(href, activePath);
            return (
              <Link
                key={href}
                href={href}
                prefetch={true}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "sidebar-link relative flex min-h-11 items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium",
                  active ? "sidebar-link-active bg-surface-raised text-accent" : "text-muted hover:bg-surface-raised hover:text-foreground"
                )}
                aria-label={label}
                data-tooltip={label}
              >
                <Icon className="sidebar-icon shrink-0" size={18} strokeWidth={1.8} />
                <span className="sidebar-label min-w-0">{label}</span>
                <LinkPendingIndicator />
              </Link>
            );
          })}
          {routeReady["/projects/new"] && (
            <Link
              href="/projects/new"
              prefetch={true}
              aria-label="Создать проект"
              data-tooltip="Создать проект"
              className="sidebar-create-link sidebar-link relative mt-4 flex min-h-11 items-center gap-3 rounded-xl border border-accent/25 bg-accent/10 px-3 py-3 text-sm font-semibold text-accent hover:border-accent/50 hover:bg-accent/15"
            >
              <Plus className="sidebar-icon shrink-0" size={18} strokeWidth={2} />
              <span className="sidebar-label min-w-0">Новый проект</span>
              <LinkPendingIndicator />
            </Link>
          )}
        </nav>
        <div className="sidebar-account mt-auto flex items-center gap-3 border-t border-border px-0 pt-5">
            <Avatar fullName={fullName} avatarUrl={avatarUrl} size={isCollapsed ? 24 : 40} className="sidebar-account-avatar" />
          <div className="sidebar-label sidebar-account-label min-w-0 flex-1" aria-label={fullName}>
            <p className="truncate text-sm font-medium">{fullName}</p>
          </div>
          <SignOutButton className="sidebar-signout-button text-muted hover:text-danger" />
        </div>
      </aside>
      <nav aria-label="Основная навигация" className="mobile-navigation fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 border-t border-border bg-background/95 px-2 pb-[max(0.6rem,env(safe-area-inset-bottom))] pt-2 backdrop-blur-lg lg:hidden">
        {navigationItems.map(({ href, label, icon: Icon }) => {
          const active = isActivePath(href, activePath);
          return (
            <Link
              key={href}
              href={href}
              prefetch={true}
              aria-current={active ? "page" : undefined}
              className={cn("mobile-nav-link relative flex min-h-14 flex-col items-center justify-center gap-1 rounded-xl text-center text-xs font-medium", active ? "text-accent" : "text-muted hover:bg-surface-raised hover:text-foreground")}
            >
              <Icon className="sidebar-icon" size={18} strokeWidth={1.8} />
              <span className="max-w-full truncate">{label}</span>
              <LinkPendingIndicator />
            </Link>
          );
        })}
      </nav>
    </>
  );
}

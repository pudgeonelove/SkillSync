"use client";

import { useSyncExternalStore } from "react";
import { Moon, Sun } from "lucide-react";

const subscribers = new Set<() => void>();
let transitionTimer: number | undefined;

function subscribe(listener: () => void) {
  subscribers.add(listener);
  return () => subscribers.delete(listener);
}

function getSnapshot() {
  return document.documentElement.dataset.theme === "light";
}

function getServerSnapshot() {
  return false;
}

function setTheme(isLight: boolean) {
  const root = document.documentElement;
  if (transitionTimer) window.clearTimeout(transitionTimer);
  root.dataset.themeTransition = "true";
  root.dataset.theme = isLight ? "light" : "dark";
  try {
    window.localStorage.setItem("skillsync-theme", isLight ? "light" : "dark");
  } catch {
    root.dataset.theme = isLight ? "light" : "dark";
  }
  subscribers.forEach((listener) => listener());
  transitionTimer = window.setTimeout(() => {
    delete root.dataset.themeTransition;
    transitionTimer = undefined;
  }, 900);
}

export function resetColorTheme() {
  setTheme(false);
}

export function ThemeToggle() {
  const isLight = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const label = isLight ? "Переключить на тёмную тему" : "Переключить на светлую тему";

  return (
    <button
      type="button"
      onClick={() => setTheme(!isLight)}
      aria-label={label}
      aria-pressed={isLight}
      data-tooltip={label}
      className="theme-toggle button-control relative inline-flex size-9 min-h-9 items-center justify-center rounded-lg border border-border bg-surface-raised text-muted hover:border-border-strong hover:bg-surface hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-background"
    >
      {isLight ? <Moon size={17} aria-hidden="true" /> : <Sun size={17} aria-hidden="true" />}
    </button>
  );
}

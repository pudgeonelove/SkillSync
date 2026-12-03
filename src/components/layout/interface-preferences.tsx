"use client";

import { useSyncExternalStore } from "react";
import { Check, RotateCcw } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { resetColorTheme } from "@/components/layout/theme-toggle";

const subscribers = new Set<() => void>();
const defaultPreferences = { density: "standard", showTips: true } as const;

function subscribe(listener: () => void) {
  subscribers.add(listener);
  return () => subscribers.delete(listener);
}

function getSnapshot() {
  const root = document.documentElement;
  return `${root.dataset.density === "compact" ? "compact" : "standard"}:${root.dataset.showTips !== "false"}`;
}

function getServerSnapshot() {
  return "standard:true";
}

function writePreferences(density: "standard" | "compact", showTips: boolean) {
  document.documentElement.dataset.density = density;
  document.documentElement.dataset.showTips = String(showTips);
  try {
    window.localStorage.setItem("skillsync-preferences", JSON.stringify({ density, showTips }));
  } catch {
    document.documentElement.dataset.showTips = String(showTips);
  }
  subscribers.forEach((listener) => listener());
}

export function InterfacePreferences() {
  const [density, showTipsValue] = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot).split(":");
  const isCompact = density === "compact";
  const showTips = showTipsValue === "true";

  function reset() {
    writePreferences(defaultPreferences.density, defaultPreferences.showTips);
    resetColorTheme();
  }

  return (
    <Card className="mt-6 p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="font-display text-base font-medium">Настройки интерфейса</h2>
          <p className="mt-1 text-sm text-muted">Сохраняются в этом браузере и сразу меняют вид рабочих списков.</p>
        </div>
        <Button type="button" variant="ghost" onClick={reset}><RotateCcw size={15} /> Сбросить</Button>
      </div>

      <fieldset className="mt-5">
        <legend className="text-sm font-medium">Плотность карточек</legend>
        <div role="radiogroup" aria-label="Плотность карточек" className="mt-2 inline-flex max-w-full rounded-xl border border-border bg-surface-sunken p-1">
          {(["standard", "compact"] as const).map((value) => {
            const selected = value === density;
            return (
              <button key={value} type="button" role="radio" aria-checked={selected} onClick={() => writePreferences(value, showTips)} className={`inline-flex min-h-10 items-center gap-2 rounded-lg px-3 text-sm transition-colors duration-180 ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${selected ? "bg-surface-raised text-foreground" : "text-muted hover:text-foreground"}`}>
                {selected && <Check size={14} aria-hidden="true" />}
                {value === "standard" ? "Стандартная" : "Компактная"}
              </button>
            );
          })}
        </div>
      </fieldset>

      <label className="mt-5 flex min-h-11 cursor-pointer items-center gap-3 text-sm text-foreground">
        <input type="checkbox" checked={showTips} onChange={(event) => writePreferences(isCompact ? "compact" : "standard", event.target.checked)} className="size-4 accent-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-background" />
        Показывать подсказки клавиш
      </label>
      <p className="mt-2 text-sm text-muted">Нажми /, чтобы перейти к поиску; Escape закрывает редактор профиля.</p>
    </Card>
  );
}

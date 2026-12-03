"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { ArrowRight, CircleHelp, X } from "lucide-react";

const shortcuts = [
  { key: "/", label: "Перейти к поиску", detail: "На страницах, где есть строка поиска." },
  { key: "Esc", label: "Закрыть окно", detail: "Редактор профиля и открытые меню." },
  { key: "?", label: "Открыть эту панель", detail: "Быстрые переходы и подсказки." },
];

export function QuickGuide() {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    function openFromKeyboard(event: KeyboardEvent) {
      const target = event.target;
      const editing = target instanceof HTMLElement && (
        target.isContentEditable || target.matches("input, textarea, select")
      );
      if (event.key === "?" && !editing && !event.metaKey && !event.ctrlKey && !event.altKey) {
        event.preventDefault();
        if (!dialogRef.current?.open) dialogRef.current?.showModal();
      }
    }

    window.addEventListener("keydown", openFromKeyboard);
    return () => window.removeEventListener("keydown", openFromKeyboard);
  }, []);

  function close() {
    if (dialogRef.current?.open) dialogRef.current.close();
  }

  return (
    <>
      <button type="button" onClick={() => dialogRef.current?.showModal()} aria-label="Быстрые команды и горячие клавиши" data-tooltip="Быстрые команды · ?" className="quick-guide-toggle button-control relative hidden size-9 min-h-9 items-center justify-center rounded-lg border border-border bg-surface-raised text-muted hover:border-border-strong hover:bg-surface hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-background lg:inline-flex">
        <CircleHelp size={17} aria-hidden="true" />
      </button>
      <dialog ref={dialogRef} aria-labelledby="quick-guide-title" className="quick-guide-dialog">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="font-mono text-xs text-accent">SKILLSYNC · БЫСТРЫЕ КОМАНДЫ</p>
            <h2 id="quick-guide-title" className="mt-2 font-display text-lg font-semibold">Куда перейти?</h2>
          </div>
          <button type="button" onClick={close} aria-label="Закрыть панель" className="button-control inline-flex size-9 shrink-0 items-center justify-center rounded-lg border border-border bg-surface-raised text-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"><X size={17} /></button>
        </div>

        <nav aria-label="Быстрые переходы" className="mt-5 grid gap-2">
          {[
            ["/projects", "Каталог проектов и участников"],
            ["/projects/new", "Опубликовать проект"],
            ["/applications", "Открыть заявки"],
            ["/profile", "Настроить профиль"],
          ].map(([href, label]) => (
            <Link key={href} href={href} prefetch={true} onClick={close} className="quick-guide-link flex min-h-11 items-center justify-between gap-3 rounded-xl border border-border bg-surface-sunken px-3 text-sm font-medium text-foreground hover:border-accent/40 hover:bg-surface-raised focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent">
              {label}<ArrowRight size={15} className="shrink-0 text-muted" />
            </Link>
          ))}
        </nav>

        <div className="mt-5 border-t border-border pt-4">
          <h3 className="text-sm font-medium">Горячие клавиши</h3>
          <ul className="mt-3 space-y-2">
            {shortcuts.map((shortcut) => (
              <li key={shortcut.key} className="flex items-center gap-3 text-sm text-muted">
                <kbd className="inline-flex min-w-10 justify-center rounded-md border border-border bg-surface-raised px-2 py-1 font-mono text-xs text-foreground">{shortcut.key}</kbd>
                <span><span className="text-foreground">{shortcut.label}</span><span className="ml-2">{shortcut.detail}</span></span>
              </li>
            ))}
          </ul>
        </div>
      </dialog>
    </>
  );
}

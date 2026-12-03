"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";

function fallbackCopy(value: string) {
  const field = document.createElement("textarea");
  field.value = value;
  field.setAttribute("readonly", "");
  field.style.position = "fixed";
  field.style.opacity = "0";
  document.body.append(field);
  field.select();
  const copied = document.execCommand("copy");
  field.remove();
  if (!copied) throw new Error("copy-failed");
}

export function CopyProjectLink() {
  const [feedback, setFeedback] = useState<"idle" | "copied" | "error">("idle");

  async function copyLink() {
    try {
      const value = window.location.href;
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(value);
      } else {
        fallbackCopy(value);
      }
      setFeedback("copied");
    } catch {
      setFeedback("error");
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button type="button" onClick={copyLink} className="action-link inline-flex min-h-10 items-center gap-2 rounded-lg border border-border bg-surface-raised px-3 text-sm font-medium text-foreground hover:border-border-strong hover:bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-background">
        {feedback === "copied" ? <Check size={15} aria-hidden="true" /> : <Copy size={15} aria-hidden="true" />}
        {feedback === "copied" ? "Скопировано" : "Скопировать ссылку"}
      </button>
      {feedback === "error" && <span role="status" className="text-sm text-danger-soft">Не удалось скопировать ссылку.</span>}
      {feedback === "copied" && <span className="sr-only" role="status">Ссылка на проект скопирована.</span>}
    </div>
  );
}

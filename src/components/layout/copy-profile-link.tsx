"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";

function copyWithFallback(value: string) {
  const input = document.createElement("textarea");
  input.value = value;
  input.setAttribute("readonly", "");
  input.style.position = "fixed";
  input.style.opacity = "0";
  document.body.append(input);
  input.select();
  const copied = document.execCommand("copy");
  input.remove();
  if (!copied) throw new Error("copy-failed");
}

export function CopyProfileLink() {
  const [state, setState] = useState<"idle" | "copied" | "error">("idle");

  async function copyProfileLink() {
    const url = `${window.location.origin}/profile`;
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(url);
      } else {
        copyWithFallback(url);
      }
      setState("copied");
    } catch {
      setState("error");
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button type="button" onClick={copyProfileLink} aria-live="polite" className="action-link inline-flex min-h-12 items-center gap-2 rounded-xl border border-border-strong bg-surface-raised px-4 text-sm font-medium text-foreground hover:border-accent/50 hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-background">
        {state === "copied" ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}
        {state === "copied" ? "Скопировано" : "Поделиться профилем"}
      </button>
      {state === "error" && <span role="status" className="text-sm text-danger-soft">Не удалось скопировать ссылку.</span>}
    </div>
  );
}

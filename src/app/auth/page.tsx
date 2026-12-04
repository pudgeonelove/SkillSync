"use client";

import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, LoaderCircle, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createClient } from "@/lib/supabase/client";

type AuthMode = "signin" | "signup";
type GithubButtonState = "idle" | "loading" | "unavailable";

function translateAuthError(message: string) {
  const normalized = message.toLowerCase();

  if (normalized.includes("invalid login credentials") || normalized.includes("invalid credentials")) {
    return "Неверный email или пароль. Проверьте данные и попробуйте ещё раз.";
  }
  if (normalized.includes("user already registered") || normalized.includes("already been registered")) {
    return "Этот email уже зарегистрирован. Войдите в аккаунт.";
  }
  if (normalized.includes("password") && (normalized.includes("weak") || normalized.includes("least"))) {
    return "Пароль слишком простой. Используйте не менее 8 символов.";
  }
  if (normalized.includes("email") && normalized.includes("invalid")) {
    return "Введите корректный адрес электронной почты.";
  }
  if (normalized.includes("rate limit")) {
    return "Слишком много попыток. Подождите немного и попробуйте снова.";
  }

  return "Не удалось выполнить запрос. Проверьте соединение и повторите попытку.";
}

export default function AuthPage() {
  const router = useRouter();
  const [mode, setMode] = useState<AuthMode>("signin");
  const signinTabRef = useRef<HTMLButtonElement>(null);
  const signupTabRef = useRef<HTMLButtonElement>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [githubButtonState, setGithubButtonState] = useState<GithubButtonState>("idle");
  const githubLoadingTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const githubResetTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  function clearGithubTimers() {
    if (githubLoadingTimer.current) clearTimeout(githubLoadingTimer.current);
    if (githubResetTimer.current) clearTimeout(githubResetTimer.current);
    githubLoadingTimer.current = null;
    githubResetTimer.current = null;
  }

  useEffect(() => () => {
    if (githubLoadingTimer.current) clearTimeout(githubLoadingTimer.current);
    if (githubResetTimer.current) clearTimeout(githubResetTimer.current);
  }, []);

  function handleGithubClick() {
    if (githubButtonState !== "idle") {
      clearGithubTimers();
      setGithubButtonState("idle");
      return;
    }

    setGithubButtonState("loading");
    githubLoadingTimer.current = setTimeout(() => {
      setGithubButtonState("unavailable");
      githubResetTimer.current = setTimeout(() => setGithubButtonState("idle"), 2200);
    }, 600);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setNotice("");

    if (mode === "signup" && password.length < 8) {
      setError("Пароль должен содержать не менее 8 символов.");
      return;
    }

    setIsLoading(true);
    try {
      const supabase = createClient();

      if (mode === "signup") {
        const { data, error: authError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: { data: { full_name: name.trim() } },
        });

        if (authError) {
          setError(translateAuthError(authError.message));
          return;
        }

        if (data.session) {
          router.replace("/onboarding");
          router.refresh();
          return;
        }

        setNotice("Проверьте почту: мы отправили ссылку для подтверждения регистрации.");
        return;
      }

      const { error: authError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (authError) {
        setError(translateAuthError(authError.message));
        return;
      }

      router.replace("/");
      router.refresh();
    } catch (caught) {
      const message = caught instanceof Error ? caught.message : "";
      setError(message.startsWith("Добавьте NEXT_PUBLIC_") ? message : "Не удалось подключиться к сервису авторизации. Проверьте соединение и попробуйте снова.");
    } finally {
      setIsLoading(false);
    }
  }

  function changeMode(nextMode: AuthMode) {
    setMode(nextMode);
    setError("");
    setNotice("");
  }

  function handleModeKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      const nextMode = mode === "signin" ? "signup" : "signin";
      changeMode(nextMode);
      window.requestAnimationFrame(() => (nextMode === "signin" ? signinTabRef.current : signupTabRef.current)?.focus());
    }
  }

  return (
    <main className="auth-stage relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-8 sm:py-10">
      <div aria-hidden="true" className="hacker-grid pointer-events-none absolute inset-0" />
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
        <div className="absolute left-[8%] top-[14%] size-[24rem] rounded-full bg-lime-300/10 blur-[100px] animate-[auth-light-breathe_12s_ease-in-out_infinite_alternate]" />
        <div className="absolute bottom-[8%] right-[10%] size-[22rem] rounded-full bg-emerald-300/10 blur-[100px] animate-[auth-light-breathe_16s_ease-in-out_infinite_alternate]" style={{ animationDelay: "-6s" }} />
      </div>
      <Card className="auth-form-card relative z-10 w-full max-w-md p-5 sm:p-8">
        <div className="mb-6 flex justify-center">
          <div className="flex items-center gap-3">
            <span className="grid size-11 place-items-center rounded-xl bg-[#d4ff3a] text-[#09090b]"><Zap size={21} fill="currentColor" /></span>
            <span className="font-display text-lg font-bold tracking-tight">SkillSync<span className="text-accent">.</span></span>
          </div>
        </div>
        <h1 className="sr-only">Вход в SkillSync</h1>

        <button type="button" onClick={handleGithubClick} aria-live="polite" className="github-auth-button group relative isolate flex min-h-12 w-full items-center justify-center gap-2 overflow-hidden rounded-xl border border-white/15 bg-zinc-900/90 px-4 py-3 text-sm font-medium text-zinc-100 transition-[transform,background-color,border-color,color,box-shadow] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-white/30 hover:bg-zinc-900 hover:shadow-[0_0_24px_rgba(244,244,245,0.08)] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-400 focus-visible:ring-offset-2 focus-visible:ring-offset-background">
          <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-0 w-1/2 -translate-x-[180%] skew-x-[-18deg] bg-gradient-to-r from-transparent via-white/10 to-transparent transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-[280%]" />
          <span className="relative z-10 inline-flex min-w-0 items-center justify-center gap-2">
            {githubButtonState === "loading" ? <LoaderCircle size={18} className="shrink-0 animate-spin motion-reduce:animate-none" /> : <svg aria-hidden="true" viewBox="0 0 24 24" className="size-[18px] shrink-0 fill-current"><path d="M12 .5C5.65.5.5 5.65.5 12c0 5.1 3.3 9.4 7.9 10.9.6.1.8-.3.8-.6v-2.1c-3.2.7-3.9-.8-3.9-.8-.5-1.3-1.3-1.6-1.3-1.6-1.1-.8.1-.8.1-.8 1.2.1 1.8 1.2 1.8 1.2 1 .1.8 2.7 3.8 1.9.1-.8.4-1.4.7-1.7-2.6-.3-5.3-1.3-5.3-5.8 0-1.3.5-2.3 1.2-3.1-.1-.3-.5-1.5.1-3.1 0 0 1-.3 3.2 1.2a11 11 0 0 1 5.8 0C17.9 5.8 19 6.1 19 6.1c.6 1.6.2 2.8.1 3.1.8.8 1.2 1.8 1.2 3.1 0 4.5-2.7 5.5-5.3 5.8.4.3.8 1 .8 2v3c0 .3.2.7.8.6A11.5 11.5 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z" /></svg>}
            <span key={githubButtonState} className="auth-copy-transition truncate">{githubButtonState === "loading" ? "Подождите…" : githubButtonState === "unavailable" ? "Вход через GitHub пока недоступен" : "Продолжить через GitHub"}</span>
          </span>
        </button>

        <div className="my-6 flex items-center gap-3">
          <span aria-hidden="true" className="h-px flex-1 bg-border" />
          <span className="text-xs text-muted">или</span>
          <span aria-hidden="true" className="h-px flex-1 bg-border" />
        </div>

          <div role="tablist" aria-label="Способ авторизации" className="auth-mode-tabs mb-6 grid grid-cols-2 rounded-xl border border-border bg-surface-sunken p-1">
            <span aria-hidden="true" className={`auth-mode-indicator ${mode === "signup" ? "auth-mode-indicator-signup" : ""}`} />
            <button ref={signinTabRef} id="auth-signin-tab" type="button" role="tab" aria-controls="auth-form" aria-selected={mode === "signin"} tabIndex={mode === "signin" ? 0 : -1} onKeyDown={handleModeKeyDown} onClick={() => changeMode("signin")} className={`auth-mode-tab min-h-10 rounded-lg text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-400 focus-visible:ring-offset-2 focus-visible:ring-offset-background ${mode === "signin" ? "text-foreground" : "text-muted hover:text-foreground"}`}>
              Вход
            </button>
            <button ref={signupTabRef} id="auth-signup-tab" type="button" role="tab" aria-controls="auth-form" aria-selected={mode === "signup"} tabIndex={mode === "signup" ? 0 : -1} onKeyDown={handleModeKeyDown} onClick={() => changeMode("signup")} className={`auth-mode-tab min-h-10 rounded-lg text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-400 focus-visible:ring-offset-2 focus-visible:ring-offset-background ${mode === "signup" ? "text-foreground" : "text-muted hover:text-foreground"}`}>
              Регистрация
            </button>
          </div>

          <form id="auth-form" role="tabpanel" aria-labelledby={mode === "signin" ? "auth-signin-tab" : "auth-signup-tab"} onSubmit={handleSubmit} className="auth-form">
            <div className={`auth-reveal ${mode === "signup" ? "is-open" : ""}`} aria-hidden={mode !== "signup"} inert={mode !== "signup"}>
              <div className="auth-reveal-inner space-y-2">
                <Label htmlFor="full-name">Имя</Label>
                <Input id="full-name" name="name" autoComplete="name" placeholder="Как к тебе обращаться" value={name} onChange={(event) => setName(event.target.value)} required={mode === "signup"} disabled={mode !== "signup"} maxLength={100} />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input id="email" name="email" type="email" autoComplete="email" placeholder="you@example.com" value={email} onChange={(event) => setEmail(event.target.value)} required maxLength={254} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Пароль</Label>
              <Input id="password" name="password" type="password" autoComplete={mode === "signin" ? "current-password" : "new-password"} placeholder="••••••••" value={password} onChange={(event) => setPassword(event.target.value)} required minLength={mode === "signup" ? 8 : undefined} />
              <p aria-hidden={mode !== "signup"} className={`auth-password-hint text-sm leading-5 text-muted ${mode === "signup" ? "is-open" : ""}`}>Не менее 8 символов. Используй пароль, который сложно угадать.</p>
            </div>
            {error && <p role="alert" className="rounded-xl border border-danger/30 bg-danger/10 px-3 py-2.5 text-sm leading-5 text-danger-soft">{error}</p>}
            {notice && <p role="status" className="rounded-xl border border-success/30 bg-success/10 px-3 py-2.5 text-sm leading-5 text-success">{notice}</p>}
            <Button type="submit" className="auth-submit-button w-full" disabled={isLoading}>
              {isLoading ? <><LoaderCircle size={17} className="animate-spin" /> Подождите…</> : <><span key={mode} className="auth-copy-transition">{mode === "signin" ? "Войти" : "Создать аккаунт"}</span><ArrowRight size={17} /></>}
            </Button>
            </form>
      </Card>
    </main>
  );
}

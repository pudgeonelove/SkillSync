"use client";

import { useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, LoaderCircle, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createClient } from "@/lib/supabase/client";

type AuthMode = "signin" | "signup";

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
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-10">
      <div aria-hidden="true" className="hacker-grid pointer-events-none absolute inset-0" />
      <div className="relative z-10 w-full max-w-[460px]">
        <div className="mb-8 flex justify-center">
          <div className="flex items-center gap-3">
            <span className="grid size-11 place-items-center rounded-xl bg-accent text-accent-foreground"><Zap size={21} fill="currentColor" /></span>
            <span className="font-display text-lg font-bold tracking-tight">SkillSync<span className="text-accent">.</span></span>
          </div>
        </div>
        <Card interactive className="auth-form-card p-5 sm:p-8">
          <div className="mb-7">
            <h1 className="font-display text-2xl font-semibold tracking-tight">
              <span key={mode} className="auth-copy-transition">{mode === "signin" ? "С возвращением" : "Создай аккаунт"}</span>
            </h1>
          </div>

          <div role="tablist" aria-label="Способ авторизации" className="auth-mode-tabs mb-6 grid grid-cols-2 rounded-xl border border-border bg-surface-sunken p-1">
            <span aria-hidden="true" className={`auth-mode-indicator ${mode === "signup" ? "auth-mode-indicator-signup" : ""}`} />
            <button ref={signinTabRef} id="auth-signin-tab" type="button" role="tab" aria-controls="auth-form" aria-selected={mode === "signin"} tabIndex={mode === "signin" ? 0 : -1} onKeyDown={handleModeKeyDown} onClick={() => changeMode("signin")} className={`auth-mode-tab min-h-10 rounded-lg text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-background ${mode === "signin" ? "text-foreground" : "text-muted hover:text-foreground"}`}>
              Вход
            </button>
            <button ref={signupTabRef} id="auth-signup-tab" type="button" role="tab" aria-controls="auth-form" aria-selected={mode === "signup"} tabIndex={mode === "signup" ? 0 : -1} onKeyDown={handleModeKeyDown} onClick={() => changeMode("signup")} className={`auth-mode-tab min-h-10 rounded-lg text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-background ${mode === "signup" ? "text-foreground" : "text-muted hover:text-foreground"}`}>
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
            <Button type="submit" className="w-full" disabled={isLoading}>
              {isLoading ? <><LoaderCircle size={17} className="animate-spin" /> Подождите…</> : <><span key={mode} className="auth-copy-transition">{mode === "signin" ? "Войти" : "Создать аккаунт"}</span><ArrowRight size={17} /></>}
            </Button>
          </form>
        </Card>
      </div>
    </main>
  );
}

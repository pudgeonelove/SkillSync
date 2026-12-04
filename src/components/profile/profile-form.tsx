"use client";

import { useActionState, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Check, Search } from "lucide-react";
import { saveProfileAction, type ProfileFormState } from "@/app/actions/profile";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { profileStatusLabels } from "@/lib/profile";
import { cn } from "@/lib/utils";
import type { ProfileStatus } from "@/types/database";
import type { Profile, Skill } from "@/types/domain";

type SelectedSkill = { skill_id: number; level: number };
type ProfileFormProps = {
  profile: Profile;
  skills: Skill[];
  selectedSkills: SelectedSkill[];
  mode: "onboarding" | "edit";
};

const statusOptions: ProfileStatus[] = ["looking_for_team", "building_project", "open_to_offers"];
const roleSuggestions = ["Frontend", "Backend", "Fullstack", "UI/UX Design", "Mobile", "AI/ML", "Product / PM", "GameDev"];
const interestTags = ["Web", "AI", "EdTech", "FinTech", "GameDev", "Open Source", "Mobile", "Design", "Хакатоны", "Пет-проекты", "Олимпиады"];
const levelLabels = ["", "Базовый", "Начальный", "Уверенный", "Продвинутый", "Экспертный"];
const initialActionState: ProfileFormState = {};

function toggleDelimitedValue(value: string, tag: string) {
  const values = value.split(",").map((item) => item.trim()).filter(Boolean);
  const exists = values.some((item) => item.toLocaleLowerCase("ru-RU") === tag.toLocaleLowerCase("ru-RU"));
  const next = exists
    ? values.filter((item) => item.toLocaleLowerCase("ru-RU") !== tag.toLocaleLowerCase("ru-RU"))
    : [...values, tag];
  return next.join(", ");
}

function initials(value: string) {
  return value.trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toLocaleUpperCase("ru-RU")).join("") || "SS";
}

export function ProfileForm({ profile, skills, selectedSkills, mode }: ProfileFormProps) {
  const router = useRouter();
  const [state, formAction, isPending] = useActionState(saveProfileAction, initialActionState);
  const [step, setStep] = useState(0);
  const [fullName, setFullName] = useState(profile.full_name);
  const [username, setUsername] = useState(profile.username ?? "");
  const [desiredRole, setDesiredRole] = useState(profile.desired_role);
  const [direction, setDirection] = useState(profile.direction);
  const [bio, setBio] = useState(profile.bio);
  const [status, setStatus] = useState<ProfileStatus>(profile.status);
  const [githubUrl, setGithubUrl] = useState(profile.github_url ?? "");
  const [portfolioUrl, setPortfolioUrl] = useState(profile.portfolio_url ?? "");
  const [search, setSearch] = useState("");
  const [localError, setLocalError] = useState("");
  const [selected, setSelected] = useState<Record<number, number>>(() =>
    Object.fromEntries(selectedSkills.map(({ skill_id, level }) => [skill_id, level]))
  );
  const [initialValues, setInitialValues] = useState(() => ({
    fullName: profile.full_name,
    username: profile.username ?? "",
    desiredRole: profile.desired_role,
    direction: profile.direction,
    bio: profile.bio,
    status: profile.status,
    githubUrl: profile.github_url ?? "",
    portfolioUrl: profile.portfolio_url ?? "",
    selected: Object.fromEntries(selectedSkills.map(({ skill_id, level }) => [skill_id, level])) as Record<number, number>,
  }));
  const currentValues = useMemo(() => ({
    fullName,
    username,
    desiredRole,
    direction,
    bio,
    status,
    githubUrl,
    portfolioUrl,
    selected: Object.fromEntries(Object.entries(selected).sort(([left], [right]) => Number(left) - Number(right))),
  }), [bio, direction, fullName, githubUrl, portfolioUrl, selected, status, username, desiredRole]);
  const isDirty = JSON.stringify(currentValues) !== JSON.stringify(initialValues);
  const wasPendingRef = useRef(isPending);

  useEffect(() => {
    if (wasPendingRef.current && !isPending && state.success) {
      setInitialValues(currentValues);
    }
    wasPendingRef.current = isPending;
  }, [currentValues, isPending, state.success]);

  useEffect(() => {
    if (!isDirty || isPending) return;
    function guardBeforeUnload(event: BeforeUnloadEvent) {
      event.preventDefault();
      event.returnValue = "";
    }
    window.addEventListener("beforeunload", guardBeforeUnload);
    return () => window.removeEventListener("beforeunload", guardBeforeUnload);
  }, [isDirty, isPending]);

  useEffect(() => {
    if (state.redirectTo) {
      router.replace(state.redirectTo);
      router.refresh();
    } else if (state.success && mode === "edit") {
      router.refresh();
    }
  }, [mode, router, state.redirectTo, state.success]);

  const selectedSkillData = useMemo(
    () => skills.filter((skill) => selected[skill.id]).map((skill) => ({ ...skill, level: selected[skill.id] })),
    [selected, skills]
  );
  const categories = useMemo(() => {
    const query = search.trim().toLocaleLowerCase("ru-RU");
    const filtered = query ? skills.filter((skill) => `${skill.name} ${skill.category}`.toLocaleLowerCase("ru-RU").includes(query)) : skills;
    return filtered.reduce<Record<string, Skill[]>>((groups, skill) => {
      (groups[skill.category] ??= []).push(skill);
      return groups;
    }, {});
  }, [search, skills]);
  const serializedSkills = JSON.stringify(selectedSkillData.map(({ id, level }) => ({ skillId: id, level })));

  function toggleSkill(skillId: number) {
    setSelected((current) => {
      const next = { ...current };
      if (next[skillId]) delete next[skillId];
      else next[skillId] = 3;
      return next;
    });
  }

  function resetToSavedValues() {
    const values = initialValues;
    setFullName(values.fullName);
    setUsername(values.username);
    setDesiredRole(values.desiredRole);
    setDirection(values.direction);
    setBio(values.bio);
    setStatus(values.status);
    setGithubUrl(values.githubUrl);
    setPortfolioUrl(values.portfolioUrl);
    setSelected(values.selected);
    setSearch("");
    setStep(0);
    setLocalError("");
  }

  function continueToSkills() {
    if (!fullName.trim() || fullName.length > 100) {
      setLocalError("Укажи имя длиной до 100 символов.");
      return;
    }
    if (username && !/^[a-z0-9_]{3,30}$/i.test(username)) {
      setLocalError("Никнейм должен содержать 3–30 символов: латиницу, цифры и _ .");
      return;
    }
    if (bio.length > 500) {
      setLocalError("Био должно содержать не более 500 символов.");
      return;
    }
    setLocalError("");
    setStep(1);
  }

  function continueToInterests() {
    if (!desiredRole.trim() || desiredRole.length > 100) {
      setLocalError("Укажи основную роль длиной до 100 символов.");
      return;
    }
    if (selectedSkillData.length === 0) {
      setLocalError("Выбери хотя бы один навык.");
      return;
    }
    setLocalError("");
    setStep(2);
  }

  const stepTitles = ["О себе", "Роль и навыки", "Интересы"];
  const heading = mode === "onboarding" ? "Соберём твой профиль" : "Редактирование профиля";

  return (
    <form action={formAction} data-profile-form={mode} data-unsaved={isDirty ? "true" : "false"} className="space-y-6">
      <input type="hidden" name="form_mode" value={mode} />
      <input type="hidden" name="skill_levels" value={serializedSkills} />
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
            <p className="font-mono text-xs tracking-[0.04em] tabular-nums text-accent">Настройка профиля · {String(step + 1).padStart(2, "0")} / 03</p>
          <h1 className="mt-2 font-display text-2xl font-semibold tracking-tight sm:text-3xl">{heading}</h1>
          <p className="mt-2 max-w-xl text-sm leading-6 text-muted">Расскажи командам, кто ты и над чем хочешь работать.</p>
        </div>
        <div aria-label={`Шаг ${step + 1} из 3`} className="flex items-center gap-2">
          {stepTitles.map((title, index) => (
            <span key={title} className={cn("h-1.5 w-8 transition-colors duration-180 ease-[cubic-bezier(0.22,1,0.36,1)] sm:w-12", index <= step ? "bg-accent" : "bg-surface-raised")} />
          ))}
        </div>
      </div>

      <Card className="p-5 sm:p-7">
        <section hidden={step !== 0} aria-labelledby="about-heading" className="space-y-5">
          <div>
            <h2 id="about-heading" className="font-display text-lg font-medium">Базовая информация</h2>
            <p className="mt-1 text-sm text-muted">Эти данные видны другим участникам платформы.</p>
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="profile-name">Имя</Label>
              <Input id="profile-name" name="full_name" autoComplete="name" value={fullName} onChange={(event) => setFullName(event.target.value)} maxLength={100} required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="profile-username">Никнейм</Label>
              <Input id="profile-username" name="username" autoComplete="nickname" placeholder="например, anya_dev" value={username} onChange={(event) => setUsername(event.target.value.toLowerCase())} maxLength={30} />
              <p className="text-xs text-muted">3–30 символов: латиница, цифры и _ .</p>
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="profile-bio">Коротко о себе</Label>
            <textarea id="profile-bio" name="bio" value={bio} onChange={(event) => setBio(event.target.value)} maxLength={500} rows={4} placeholder="Чем увлекаешься и какие проекты хочешь собирать?" className="w-full resize-y rounded-xl border border-border bg-surface-sunken px-4 py-3 text-sm leading-6 text-foreground outline-none placeholder:text-muted focus-visible:border-accent focus-visible:ring-2 focus-visible:ring-accent/15" />
            <p className="text-right font-mono text-xs text-muted">{bio.length}/500</p>
          </div>
          <fieldset className="space-y-2">
            <legend className="text-sm font-medium">Статус поиска</legend>
            <div className="grid gap-2 sm:grid-cols-3">
              {statusOptions.map((option) => (
                <label key={option} className={cn("flex min-h-12 cursor-pointer items-center gap-2 rounded-xl border px-3 py-3 text-sm transition-colors duration-180 ease-[cubic-bezier(0.22,1,0.36,1)]", status === option ? "border-accent/50 bg-surface-raised text-foreground" : "border-border bg-surface-sunken text-muted hover:border-border-strong")}>
                  <input type="radio" name="status" value={option} checked={status === option} onChange={() => setStatus(option)} className="accent-accent" />
                  {profileStatusLabels[option]}
                </label>
              ))}
            </div>
          </fieldset>
          <div className="grid gap-5 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="profile-github">GitHub</Label>
              <Input id="profile-github" name="github_url" type="url" placeholder="https://github.com/username" value={githubUrl} onChange={(event) => setGithubUrl(event.target.value)} maxLength={200} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="profile-portfolio">Портфолио</Label>
              <Input id="profile-portfolio" name="portfolio_url" type="url" placeholder="https://…" value={portfolioUrl} onChange={(event) => setPortfolioUrl(event.target.value)} maxLength={200} />
            </div>
          </div>
        </section>

        <section hidden={step !== 1} aria-labelledby="skills-heading" className="space-y-5">
          <div>
            <h2 id="skills-heading" className="font-display text-lg font-medium">Роль и стек</h2>
            <p className="mt-1 text-sm text-muted">Укажи направление и выбери навыки с уровнем владения.</p>
          </div>
          <div className="space-y-2">
            <Label htmlFor="desired-role">Основная роль</Label>
            <Input id="desired-role" name="desired_role" list="role-suggestions" value={desiredRole} onChange={(event) => setDesiredRole(event.target.value)} placeholder="Например, Frontend" maxLength={100} required />
            <datalist id="role-suggestions">{roleSuggestions.map((role) => <option key={role} value={role} />)}</datalist>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <Label>Навыки</Label>
              <p className="mt-1 text-xs text-muted">Выбрано: {selectedSkillData.length}</p>
            </div>
            <label className="relative block w-full sm:w-64">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
              <span className="sr-only">Поиск навыков</span>
              <Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Найти навык" className="h-10 pl-9" />
            </label>
          </div>
          {skills.length === 0 ? (
            <div className="rounded-xl border border-warning/30 bg-warning/10 p-4 text-sm leading-6 text-warning">Список навыков временно недоступен. Попробуйте позже.</div>
          ) : (
            <div className="max-h-[390px] space-y-5 overflow-y-auto pr-1">
              {Object.entries(categories).map(([category, categorySkills]) => (
                <div key={category}>
                  <p className="mb-2 text-xs text-muted">{category}</p>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {categorySkills.map((skill) => {
                      const level = selected[skill.id];
                      return (
                        <div key={skill.id} className={cn("flex items-center gap-2 rounded-xl border px-3 py-2.5", level ? "border-match/50 bg-match/10" : "border-border bg-surface-sunken")}>
                          <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-2 text-sm">
                            <input type="checkbox" checked={Boolean(level)} onChange={() => toggleSkill(skill.id)} className="size-4 accent-[#7c5cff]" />
                            <span className="truncate">{skill.name}</span>
                          </label>
                          {level ? (
                            <label className="flex shrink-0 items-center gap-1.5 text-xs text-muted">
                              <span className="sr-only">Уровень навыка {skill.name}</span>
                              <select value={level} onChange={(event) => setSelected((current) => ({ ...current, [skill.id]: Number(event.target.value) }))} className="max-w-28 rounded-lg border border-border bg-surface px-2 py-1.5 text-xs text-foreground outline-none focus-visible:border-accent">
                                {[1, 2, 3, 4, 5].map((value) => <option key={value} value={value}>{value} · {levelLabels[value]}</option>)}
                              </select>
                            </label>
                          ) : null}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
              {Object.keys(categories).length === 0 && <p className="rounded-xl border border-border p-4 text-sm text-muted">По этому запросу навыки не найдены.</p>}
            </div>
          )}
        </section>

        <section hidden={step !== 2} aria-labelledby="interests-heading" className="space-y-6">
          <div>
            <h2 id="interests-heading" className="font-display text-lg font-medium">Интересы и цели</h2>
            <p className="mt-1 text-sm text-muted">Выбери темы проектов, которые тебе интересны. Они сохраняются в поле «Направление».</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {interestTags.map((tag) => {
              const chosen = direction.split(",").some((value) => value.trim().toLocaleLowerCase("ru-RU") === tag.toLocaleLowerCase("ru-RU"));
              return (
                <button key={tag} type="button" onClick={() => setDirection((value) => toggleDelimitedValue(value, tag))} aria-pressed={chosen} className={cn("rounded-full border px-4 py-2 text-sm transition-colors duration-180 ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent", chosen ? "border-border-strong bg-surface-raised text-foreground" : "border-border bg-surface-sunken text-muted hover:border-border-strong hover:text-foreground")}>
                  {chosen && <Check size={13} className="mr-1 inline" />}{tag}
                </button>
              );
            })}
          </div>
          <div className="space-y-2">
            <Label htmlFor="profile-direction">Направления / другие интересы</Label>
            <Input id="profile-direction" name="direction" value={direction} onChange={(event) => setDirection(event.target.value)} placeholder="Например: Web, EdTech, Open Source" maxLength={100} />
            <p className="text-right font-mono text-xs text-muted">{direction.length}/100</p>
          </div>
          <Card className="border-border-strong bg-surface-raised p-5">
            <div className="flex items-start gap-4">
              <div className="grid size-12 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-accent/40 to-match/60 font-display font-semibold text-foreground">{initials(fullName)}</div>
              <div className="min-w-0">
                <h3 className="truncate text-lg font-semibold">{fullName || "Твоё имя"}</h3>
                <div className="mt-1 flex flex-wrap items-center gap-2 text-xs">
                  <span className="text-accent">{desiredRole || "Основная роль"}</span>
                  <span className="text-border">·</span>
                  <span className="text-muted">{profileStatusLabels[status]}</span>
                </div>
                <p className="mt-3 text-sm leading-6 text-muted">{bio || "Здесь появится короткое описание профиля."}</p>
                {direction && <p className="mt-2 font-mono text-xs text-match">{direction}</p>}
              </div>
            </div>
            <div className="mt-4 flex flex-wrap gap-2 border-t border-border pt-4">
              {selectedSkillData.map((skill) => <span key={skill.id} className="rounded-lg border border-match/30 bg-match/10 px-2.5 py-1.5 font-mono text-xs text-match-soft">{skill.name} · {skill.level}/5</span>)}
              {selectedSkillData.length === 0 && <span className="text-xs text-muted">Выбери навыки на предыдущем шаге.</span>}
            </div>
          </Card>
        </section>

        {(localError || state.error) && <p role="alert" className="mt-5 rounded-xl border border-danger/30 bg-danger/10 px-4 py-3 text-sm leading-6 text-danger-soft">{localError || state.error}</p>}
        {state.success && !state.redirectTo && <p role="status" className="mt-5 rounded-xl border border-success/30 bg-success/10 px-4 py-3 text-sm text-success">{state.success}</p>}
        {mode === "edit" && <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4"><p role="status" className="text-sm text-muted">{isDirty ? "Есть несохранённые изменения" : "Нет несохранённых изменений"}</p><Button type="button" variant="ghost" onClick={resetToSavedValues} disabled={!isDirty || isPending}>Сбросить изменения</Button></div>}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-5">
          <div>
            {step > 0 && <Button type="button" variant="ghost" onClick={() => setStep((current) => current - 1)}><ArrowLeft size={16} /> Назад</Button>}
          </div>
          {step === 0 && <Button type="button" onClick={continueToSkills}>Дальше <ArrowRight size={16} /></Button>}
          {step === 1 && <Button type="button" onClick={continueToInterests}>К интересам <ArrowRight size={16} /></Button>}
          {step === 2 && (
            <Button type="submit" disabled={isPending || skills.length === 0}>
              {isPending ? "Сохраняем…" : mode === "onboarding" ? "Сохранить профиль" : "Сохранить изменения"}
            </Button>
          )}
        </div>
      </Card>
      <p className="text-center text-xs leading-5 text-muted">Уровни навыков от 1 до 5 помогают командам точнее оценивать совпадение.</p>
    </form>
  );
}

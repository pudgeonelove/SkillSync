"use client";

import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { ArrowRight, RotateCcw } from "lucide-react";
import { createProjectAction } from "@/app/actions/projects";
import { ProjectRolesFields, emptyProjectRole, type ProjectRoleDraft } from "@/components/projects/project-roles-fields";
import { Card } from "@/components/ui/card";
import { SubmitButton } from "@/components/ui/submit-button";
import { Button } from "@/components/ui/button";
import type { ProjectStage } from "@/types/database";
import { projectStageLabels } from "@/types/domain";

type SkillOption = { id: number; name: string; category: string };
type Draft = { title: string; tagline: string; description: string; stage: string; roles: ProjectRoleDraft[] };
const stages = Object.entries(projectStageLabels) as Array<[ProjectStage, string]>;

function readDraft(): Draft | null {
  try {
    const value: unknown = JSON.parse(window.sessionStorage.getItem("skillsync-project-draft") ?? "null");
    if (!value || typeof value !== "object") return null;
    const draft = value as Partial<Draft>;
    if (typeof draft.title !== "string" || typeof draft.tagline !== "string" || typeof draft.description !== "string" || typeof draft.stage !== "string" || !Array.isArray(draft.roles)) return null;
    const roles = draft.roles.filter((role): role is ProjectRoleDraft => Boolean(
      role && typeof role.title === "string" && typeof role.description === "string" &&
      Number.isInteger(role.slots) && Array.isArray(role.skillIds) &&
      role.skillIds.every((id) => Number.isInteger(id))
    ));
    return roles.length > 0 ? { title: draft.title, tagline: draft.tagline, description: draft.description, stage: draft.stage, roles } : null;
  } catch {
    return null;
  }
}

export function ProjectCreationForm({ skills, errorCode, errorMessage }: { skills: SkillOption[]; errorCode?: string; errorMessage?: string }) {
  const formRef = useRef<HTMLFormElement>(null);
  const [roles, setRoles] = useState<ProjectRoleDraft[]>([emptyProjectRole()]);
  const [isDirty, setIsDirty] = useState(false);

  function saveDraft(form: HTMLFormElement, nextRoles: ProjectRoleDraft[]) {
    const data = new FormData(form);
    const draft: Draft = {
      title: String(data.get("title") ?? ""),
      tagline: String(data.get("tagline") ?? ""),
      description: String(data.get("description") ?? ""),
      stage: String(data.get("stage") ?? "idea"),
      roles: nextRoles,
    };
    try {
      window.sessionStorage.setItem("skillsync-project-draft", JSON.stringify(draft));
    } catch {
      setIsDirty(true);
    }
  }

  useEffect(() => {
    if (!errorCode) return;
    const draft = readDraft();
    const form = formRef.current;
    if (!draft || !form) return;
    const setField = (name: string, value: string) => {
      const field = form.elements.namedItem(name);
      if (field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement || field instanceof HTMLSelectElement) field.value = value;
    };
    setField("title", draft.title);
    setField("tagline", draft.tagline);
    setField("description", draft.description);
    setField("stage", draft.stage);
    setRoles(draft.roles);
    setIsDirty(true);
  }, [errorCode]);

  useEffect(() => {
    if (!isDirty) return;
    function guardBeforeUnload(event: BeforeUnloadEvent) {
      event.preventDefault();
      event.returnValue = "";
    }
    function guardNavigation(event: MouseEvent) {
      const target = event.target;
      if (!(target instanceof Element)) return;
      const link = target.closest<HTMLAnchorElement>("a[href]");
      if (!link || !isDirty) return;
      if (window.confirm("Есть несохранённые данные проекта. Перейти без сохранения?")) return;
      event.preventDefault();
      event.stopPropagation();
    }
    window.addEventListener("beforeunload", guardBeforeUnload);
    document.addEventListener("click", guardNavigation, true);
    return () => {
      window.removeEventListener("beforeunload", guardBeforeUnload);
      document.removeEventListener("click", guardNavigation, true);
    };
  }, [isDirty]);

  function handleChange(event: ChangeEvent<HTMLFormElement>) {
    setIsDirty(true);
    saveDraft(event.currentTarget, roles);
  }

  function updateRoles(nextRoles: ProjectRoleDraft[]) {
    setRoles(nextRoles);
    setIsDirty(true);
    if (formRef.current) saveDraft(formRef.current, nextRoles);
  }

  function resetForm() {
    formRef.current?.reset();
    setRoles([emptyProjectRole()]);
    setIsDirty(false);
    try {
      window.sessionStorage.removeItem("skillsync-project-draft");
    } catch {
      setIsDirty(false);
    }
  }

  function submitForm(event: FormEvent<HTMLFormElement>) {
    if (roles.length === 0) {
      event.preventDefault();
      return;
    }
    setIsDirty(false);
  }

  return (
    <>
      {errorMessage && <p role="alert" className="mb-5 rounded-xl border border-danger/30 bg-danger/10 p-3 text-sm text-danger-soft">{errorMessage}</p>}
      <form ref={formRef} action={createProjectAction} onChange={handleChange} onSubmit={submitForm}>
        <input type="hidden" name="roles" value={JSON.stringify(roles)} />
        <Card className="space-y-6 p-5 sm:p-7">
          <fieldset className="grid gap-5 sm:grid-cols-2"><legend className="mb-4 font-display text-base font-medium">О проекте</legend>
            <Field label="Название" name="title" required maxLength={100} minLength={3} placeholder="Например, приложение для учёбы" />
            <label className="block text-sm font-medium">Этап<select name="stage" defaultValue="idea" className="mt-2 min-h-11 w-full rounded-xl border border-border bg-surface-sunken px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent">{stages.map(([stage, label]) => <option key={stage} value={stage}>{label}</option>)}</select></label>
            <label className="block text-sm font-medium sm:col-span-2">Коротко о проекте<input name="tagline" maxLength={140} placeholder="Что вы хотите сделать?" className="mt-2 min-h-11 w-full rounded-xl border border-border bg-surface-sunken px-3 text-sm placeholder:text-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent" /></label>
            <label className="block text-sm font-medium sm:col-span-2">Описание<textarea name="description" maxLength={3000} rows={5} placeholder="Расскажи, для кого проект и что уже сделано." className="mt-2 w-full rounded-xl border border-border bg-surface-sunken px-3 py-2.5 text-sm leading-6 placeholder:text-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent" /></label>
          </fieldset>
          <ProjectRolesFields skills={skills} roles={roles} onChange={updateRoles} />
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-5">
            <div className="flex flex-wrap items-center gap-3">
              <Button type="button" variant="ghost" onClick={resetForm} disabled={!isDirty}><RotateCcw size={15} /> Сбросить форму</Button>
              {isDirty && <span role="status" className="text-sm text-muted">Черновик сохранён в этой вкладке</span>}
            </div>
            <SubmitButton pendingText="Сохранение..." className="min-h-11 rounded-xl px-5" disabled={skills.length === 0}>Опубликовать проект <ArrowRight size={16} /></SubmitButton>
          </div>
        </Card>
      </form>
    </>
  );
}

function Field(props: { label: string; name: string; placeholder: string; required?: boolean; minLength?: number; maxLength: number }) {
  return <label className="block text-sm font-medium">{props.label}<input name={props.name} required={props.required} minLength={props.minLength} maxLength={props.maxLength} placeholder={props.placeholder} className="mt-2 min-h-11 w-full rounded-xl border border-border bg-surface-sunken px-3 text-sm placeholder:text-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent" /></label>;
}

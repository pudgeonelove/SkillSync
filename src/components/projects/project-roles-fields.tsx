"use client";

import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";

type SkillOption = { id: number; name: string; category: string };
export type ProjectRoleDraft = { title: string; description: string; slots: number; skillIds: number[] };

export const emptyProjectRole = (): ProjectRoleDraft => ({ title: "", description: "", slots: 1, skillIds: [] });

export function ProjectRolesFields({ skills, roles, onChange }: { skills: SkillOption[]; roles: ProjectRoleDraft[]; onChange: (roles: ProjectRoleDraft[]) => void }) {

  function updateRole(index: number, update: Partial<ProjectRoleDraft>) {
    onChange(roles.map((role, roleIndex) => roleIndex === index ? { ...role, ...update } : role));
  }

  return (
    <fieldset className="space-y-4 border-t border-border pt-6">
      <legend className="font-display text-base font-medium">Кого ищешь</legend>
      <input type="hidden" name="roles" value={JSON.stringify(roles)} />
      {roles.map((role, index) => (
        <div key={index} className="grid gap-4 rounded-xl border border-border bg-surface-sunken p-4 sm:grid-cols-2">
          <div className="flex items-center justify-between gap-3 sm:col-span-2">
            <h2 className="text-sm font-medium">Роль {index + 1}</h2>
            {roles.length > 1 && <Button type="button" variant="ghost" size="icon" aria-label={`Удалить роль ${index + 1}`} onClick={() => onChange(roles.filter((_, roleIndex) => roleIndex !== index))}><Trash2 size={16} /></Button>}
          </div>
          <label htmlFor={`role-title-${index}`} className="block text-sm font-medium">Название роли<input id={`role-title-${index}`} required minLength={2} maxLength={80} value={role.title} onChange={(event) => updateRole(index, { title: event.target.value })} placeholder="Например, frontend-разработчик" className="mt-2 min-h-11 w-full rounded-xl border border-border bg-surface px-3 text-sm placeholder:text-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent" /></label>
          <label htmlFor={`role-slots-${index}`} className="block text-sm font-medium">Количество мест<input id={`role-slots-${index}`} type="number" required min={1} max={20} value={role.slots} onChange={(event) => updateRole(index, { slots: Number(event.target.value) })} className="mt-2 min-h-11 w-full rounded-xl border border-border bg-surface px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent" /></label>
          <label htmlFor={`role-description-${index}`} className="block text-sm font-medium sm:col-span-2">Что предстоит делать<textarea id={`role-description-${index}`} maxLength={500} rows={3} value={role.description} onChange={(event) => updateRole(index, { description: event.target.value })} placeholder="Кратко опиши задачи роли." className="mt-2 w-full rounded-xl border border-border bg-surface px-3 py-2.5 text-sm leading-6 placeholder:text-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent" /></label>
          <label htmlFor={`role-skills-${index}`} className="block text-sm font-medium sm:col-span-2">Нужные навыки<select id={`role-skills-${index}`} multiple size={Math.min(Math.max(skills.length, 4), 8)} value={role.skillIds.map(String)} onChange={(event) => updateRole(index, { skillIds: Array.from(event.currentTarget.selectedOptions, (option) => Number(option.value)) })} className="mt-2 w-full rounded-xl border border-border bg-surface px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent">{skills.map((skill) => <option key={skill.id} value={skill.id}>{skill.name} · {skill.category}</option>)}</select><span className="mt-1 block text-xs font-normal text-muted">Можно выбрать несколько навыков с помощью Ctrl или Command.</span></label>
        </div>
      ))}
      {roles.length < 10 && <Button type="button" variant="secondary" onClick={() => onChange([...roles, emptyProjectRole()])}><Plus size={16} /> Добавить роль</Button>}
    </fieldset>
  );
}

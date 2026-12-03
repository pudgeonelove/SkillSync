"use client";

import { useEffect, useState } from "react";
import { Pencil, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ProfileForm } from "@/components/profile/profile-form";
import type { Profile, Skill } from "@/types/domain";

type ProfileEditorProps = {
  profile: Profile;
  skills: Skill[];
  selectedSkills: Array<{ skill_id: number; level: number }>;
};

export function ProfileEditor({ profile, skills, selectedSkills }: ProfileEditorProps) {
  const [isEditing, setIsEditing] = useState(false);

  function closeEditor() {
    const form = document.querySelector<HTMLFormElement>('form[data-profile-form="edit"]');
    if (form?.dataset.unsaved === "true" && !window.confirm("Есть несохранённые изменения. Закрыть редактор без сохранения?")) return;
    setIsEditing(false);
  }

  useEffect(() => {
    if (!isEditing) return;
    function handleEscape() {
      closeEditor();
    }
    function guardNavigation(event: MouseEvent) {
      const target = event.target;
      if (!(target instanceof Element)) return;
      const link = target.closest<HTMLAnchorElement>("a[href]");
      const form = document.querySelector<HTMLFormElement>('form[data-profile-form="edit"]');
      if (!link || (form && form.contains(link)) || form?.dataset.unsaved !== "true") return;
      if (window.confirm("Есть несохранённые изменения. Перейти без сохранения?")) return;
      event.preventDefault();
      event.stopPropagation();
    }
    window.addEventListener("skillsync:escape", handleEscape);
    document.addEventListener("click", guardNavigation, true);
    return () => {
      window.removeEventListener("skillsync:escape", handleEscape);
      document.removeEventListener("click", guardNavigation, true);
    };
  }, [isEditing]);

  return (
    <>
      <Button type="button" variant="secondary" onClick={() => isEditing ? closeEditor() : setIsEditing(true)}>
        {isEditing ? <><X size={16} /> Закрыть</> : <><Pencil size={16} /> Редактировать</>}
      </Button>
      {isEditing && (
        <div className="profile-editor-panel mt-8 rounded-2xl border border-border bg-surface-sunken p-4 sm:p-6">
          <ProfileForm profile={profile} skills={skills} selectedSkills={selectedSkills} mode="edit" />
        </div>
      )}
    </>
  );
}

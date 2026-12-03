"use client";

import { useEffect } from "react";

export function ClearProjectDraft() {
  useEffect(() => {
    try {
      window.sessionStorage.removeItem("skillsync-project-draft");
    } catch {
      return;
    }
  }, []);

  return null;
}

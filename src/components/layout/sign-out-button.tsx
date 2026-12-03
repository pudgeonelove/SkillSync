"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut, LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

export function SignOutButton({ className }: { className?: string }) {
  const router = useRouter();
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState("");

  async function signOut() {
    setError("");
    setIsPending(true);
    const { error } = await createClient().auth.signOut();
    setIsPending(false);
    if (!error) {
      router.replace("/auth");
      router.refresh();
    } else {
      setError("Не удалось выйти. Попробуйте ещё раз.");
    }
  }

  return (
    <span className="relative inline-flex">
      <Button type="button" variant="ghost" size="icon" className={cn("size-9 min-h-9", className)} onClick={signOut} disabled={isPending} aria-label="Выйти из аккаунта" title={error || "Выйти"}>
        {isPending ? <LoaderCircle size={16} className="animate-spin" /> : <LogOut size={16} />}
      </Button>
      {error && <span role="alert" className="absolute right-0 top-full z-40 mt-1 w-48 rounded-lg border border-danger/30 bg-surface-raised p-2 text-xs leading-4 text-danger-soft">{error}</span>}
    </span>
  );
}

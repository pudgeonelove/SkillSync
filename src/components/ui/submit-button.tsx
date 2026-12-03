"use client";

import { useFormStatus } from "react-dom";
import { Button } from "@/components/ui/button";
import type { ButtonProps } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type SubmitButtonProps = {
  children: React.ReactNode;
  pendingText: string;
  className?: string;
  disabled?: boolean;
  variant?: ButtonProps["variant"];
};

export function SubmitButton({ children, pendingText, className, disabled = false, variant }: SubmitButtonProps) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending || disabled} variant={variant} className={cn(className)}>
      {pending ? pendingText : children}
    </Button>
  );
}

import * as React from "react";
import { cn } from "@/lib/utils";

type CardProps = React.HTMLAttributes<HTMLDivElement> & { interactive?: boolean };

export function Card({ className, interactive = false, ...props }: CardProps) {
  return <div className={cn("panel-card", interactive && "panel-card-interactive", className)} {...props} />;
}

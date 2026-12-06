import { type ReactNode } from "react";
import { cn } from "@/lib/utilities";

export interface EmptyStateProps {
  title: string;
  description: string;
  icon?: ReactNode;
  action?: ReactNode;
  className?: string;
}

export function EmptyState({ title, description, icon, action, className }: EmptyStateProps) {
  return (
    <div
      className={cn(
        "border-border bg-surface-secondary flex flex-col items-center justify-center gap-3 rounded-lg border border-dashed px-6 py-10 text-center",
        className,
      )}
    >
      {icon ? (
        <span className="border-brand-accent/40 bg-surface-accent text-brand-primary flex h-11 w-11 items-center justify-center rounded-full border">
          {icon}
        </span>
      ) : null}
      <div className="flex max-w-md flex-col gap-1">
        <h3 className="type-h4 text-brand-primary">{title}</h3>
        <p className="type-body-sm text-muted-foreground">{description}</p>
      </div>
      {action ? <div className="mt-1">{action}</div> : null}
    </div>
  );
}

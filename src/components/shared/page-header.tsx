import { type ReactNode } from "react";
import { cn } from "@/lib/utilities";

export interface PageHeaderProps {
  overline?: string;
  title: string;
  description?: string;
  actions?: ReactNode;
  className?: string;
}

export function PageHeader({ overline, title, description, actions, className }: PageHeaderProps) {
  return (
    <header
      className={cn(
        "border-border flex flex-col gap-4 border-b pb-6 sm:flex-row sm:items-end sm:justify-between",
        className,
      )}
    >
      <div className="flex min-w-0 flex-1 flex-col gap-1.5 text-start">
        {overline ? (
          <div className="flex items-center gap-2">
            <span aria-hidden="true" className="bg-brand-accent h-1.5 w-5 rounded-full" />
            <p className="type-overline text-accent-text">{overline}</p>
          </div>
        ) : null}
        <h1 className="type-h1 text-brand-primary">{title}</h1>
        {description ? (
          <p className="type-body-sm text-muted-foreground max-w-2xl">{description}</p>
        ) : null}
      </div>
      {actions ? <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div> : null}
    </header>
  );
}

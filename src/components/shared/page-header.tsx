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
        "border-border-subtle flex flex-col gap-4 border-b pb-6 sm:flex-row sm:items-end sm:justify-between",
        className,
      )}
    >
      <div className="flex flex-col gap-1.5 text-start">
        {overline ? <p className="type-overline text-accent">{overline}</p> : null}
        <h1 className="type-h1 text-foreground">{title}</h1>
        {description ? (
          <p className="type-body-sm text-muted-foreground max-w-2xl">{description}</p>
        ) : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </header>
  );
}

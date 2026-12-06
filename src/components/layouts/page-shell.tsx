import { type ReactNode } from "react";
import { cn } from "@/lib/utilities";
import { Container } from "./container";

export type PageShellVariant =
  "public" | "auth" | "dashboard" | "management" | "detail" | "settings";

export interface PageShellProps {
  variant?: PageShellVariant;
  header?: ReactNode;
  sidebar?: ReactNode;
  aside?: ReactNode;
  children: ReactNode;
  className?: string;
}

/**
 * Reusable structural page layout primitives for future ROBO modules.
 * Adapts across mobile, tablet, and desktop using logical RTL/LTR-safe spacing.
 */
export function PageShell({
  variant = "public",
  header,
  sidebar,
  aside,
  children,
  className,
}: PageShellProps) {
  if (variant === "auth") {
    return (
      <div
        className={cn(
          "bg-background-secondary flex min-h-dvh items-center justify-center p-4",
          className,
        )}
      >
        <div className="border-border-subtle bg-surface shadow-card w-full max-w-md rounded-xl border p-6 sm:p-8">
          {children}
        </div>
      </div>
    );
  }

  if (variant === "dashboard" || variant === "management") {
    return (
      <div className={cn("bg-background-secondary text-foreground min-h-dvh", className)}>
        {header}
        <Container size="dashboard" className="py-6">
          <div
            className={cn(
              "grid grid-cols-1 gap-6",
              sidebar && "lg:grid-cols-[15rem_minmax(0,1fr)]",
            )}
          >
            {sidebar ? <aside className="min-w-0">{sidebar}</aside> : null}
            <main className="min-w-0">{children}</main>
          </div>
        </Container>
      </div>
    );
  }

  if (variant === "detail") {
    return (
      <div className={cn("bg-background text-foreground min-h-dvh", className)}>
        {header}
        <Container size="page" className="py-8">
          <div
            className={cn("grid grid-cols-1 gap-8", aside && "lg:grid-cols-[minmax(0,1fr)_20rem]")}
          >
            <main className="min-w-0">{children}</main>
            {aside ? <aside className="min-w-0">{aside}</aside> : null}
          </div>
        </Container>
      </div>
    );
  }

  if (variant === "settings") {
    return (
      <div className={cn("bg-background text-foreground min-h-dvh", className)}>
        {header}
        <Container size="narrow" className="py-8">
          <main className="min-w-0">{children}</main>
        </Container>
      </div>
    );
  }

  return (
    <div className={cn("bg-background text-foreground min-h-dvh", className)}>
      {header}
      <Container size="page" className="py-10">
        <main className="min-w-0">{children}</main>
      </Container>
    </div>
  );
}

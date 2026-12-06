import { type ReactNode } from "react";
import { Container } from "@/components/layouts";
import { Breadcrumbs, type BreadcrumbItem } from "@/components/ui";
import { cn } from "@/lib/utilities";

export interface PublicPageHeroProps {
  overline?: string;
  title: string;
  description?: string;
  breadcrumbs?: readonly BreadcrumbItem[];
  actions?: ReactNode;
  aside?: ReactNode;
  className?: string;
}

/**
 * Cohesive Deep Navy (#09264A) engineering-styled page hero shared across
 * all ROBO public pages for unmistakable visual continuity.
 */
export function PublicPageHero({
  overline,
  title,
  description,
  breadcrumbs,
  actions,
  aside,
  className,
}: PublicPageHeroProps) {
  return (
    <section
      className={cn(
        "border-brand-accent bg-brand-primary text-text-inverse relative overflow-hidden border-b-2",
        className,
      )}
    >
      <div
        aria-hidden="true"
        className="bg-robo-grid-dark pointer-events-none absolute inset-0 opacity-90"
      />
      <div aria-hidden="true" className="bg-robo-hero-glow pointer-events-none absolute inset-0" />

      <Container size="dashboard" className="relative py-12 sm:py-16">
        {breadcrumbs && breadcrumbs.length > 0 ? (
          <div className="mb-6">
            <Breadcrumbs
              items={breadcrumbs}
              className="[&_a]:text-text-inverse/75 [&_a:hover]:text-brand-accent [&_ol]:text-text-inverse/65 [&_span]:text-text-inverse [&_svg]:text-brand-accent/70"
            />
          </div>
        ) : null}

        <div
          className={cn(
            "grid grid-cols-1 items-center gap-8",
            aside && "lg:grid-cols-[minmax(0,1.25fr)_minmax(0,0.75fr)]",
          )}
        >
          <div className="flex min-w-0 flex-col items-start gap-4 text-start">
            {overline ? (
              <span className="border-brand-accent/40 bg-brand-secondary/90 text-brand-accent inline-flex items-center gap-2 rounded-full border px-3.5 py-1 text-xs font-semibold tracking-wide">
                <span aria-hidden="true" className="bg-brand-accent h-1.5 w-1.5 rounded-full" />
                {overline}
              </span>
            ) : null}
            <h1 className="type-display-md text-text-inverse">{title}</h1>
            {description ? (
              <p className="type-body-lg text-text-inverse/85 max-w-2xl">{description}</p>
            ) : null}
            {actions ? (
              <div className="flex flex-wrap items-center gap-3 pt-1">{actions}</div>
            ) : null}
          </div>

          {aside ? <div className="min-w-0">{aside}</div> : null}
        </div>
      </Container>
    </section>
  );
}

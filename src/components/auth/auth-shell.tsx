import { ArrowLeft } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { type ReactNode } from "react";
import { Container } from "@/components/layouts";
import { Card, CardContent } from "@/components/ui";
import { type Locale } from "@/i18n";

export interface AuthShellProps {
  locale: Locale;
  overline: string;
  title: string;
  description: string;
  backLabel: string;
  children: ReactNode;
  footer?: ReactNode;
}

export function AuthShell({
  locale,
  overline,
  title,
  description,
  backLabel,
  children,
  footer,
}: AuthShellProps) {
  return (
    <section className="bg-surface-secondary py-12 sm:py-16">
      <Container size="narrow">
        <div className="mx-auto flex max-w-lg flex-col gap-6">
          <div className="flex items-center justify-between">
            <Link
              href={`/${locale}`}
              className="text-brand-secondary hover:text-accent-text inline-flex items-center gap-2 text-sm font-medium transition-colors"
            >
              <ArrowLeft className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
              <span>{backLabel}</span>
            </Link>
          </div>

          <Card className="border-border shadow-elevated overflow-hidden">
            {/* Brand Deep Navy Header */}
            <div className="border-brand-accent bg-brand-primary bg-robo-grid-dark text-text-inverse relative overflow-hidden border-b-2 px-6 py-7 sm:px-8">
              <div
                aria-hidden="true"
                className="bg-robo-hero-glow pointer-events-none absolute inset-0"
              />
              <div className="relative flex flex-col items-start gap-3 text-start">
                <div className="inline-flex items-center rounded-lg bg-white px-2.5 py-1 shadow-xs">
                  <div className="relative flex h-7 w-20 items-center justify-center overflow-hidden">
                    <Image
                      src="/images/brand/robo-logo.jpg"
                      alt="ROBO"
                      width={80}
                      height={28}
                      className="h-16 w-20 object-cover object-center"
                    />
                  </div>
                </div>
                <span className="border-brand-accent/40 bg-brand-secondary/85 text-brand-accent inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold tracking-wide">
                  <span aria-hidden="true" className="bg-brand-accent h-1.5 w-1.5 rounded-full" />
                  {overline}
                </span>
                <h1 className="type-h2 text-text-inverse">{title}</h1>
                <p className="type-body-sm text-text-inverse/80">{description}</p>
              </div>
            </div>

            <CardContent className="p-6 sm:p-8">{children}</CardContent>

            {footer ? (
              <div className="border-border bg-surface-secondary/70 border-t px-6 py-4 sm:px-8">
                {footer}
              </div>
            ) : null}
          </Card>
        </div>
      </Container>
    </section>
  );
}

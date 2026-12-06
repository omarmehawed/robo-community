import { ArrowRight, Layers } from "lucide-react";
import { type Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Container } from "@/components/layouts";
import { Badge, Button } from "@/components/ui";
import { getPublicCopy } from "@/content/public";
import { isSupportedLocale } from "@/i18n";
import { buildPublicMetadata } from "@/lib/seo/metadata";

interface ProjectsComingSoonProps {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: ProjectsComingSoonProps): Promise<Metadata> {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) return {};
  const copy = getPublicCopy(locale);

  return buildPublicMetadata({
    locale,
    path: "/projects",
    title: `${copy.nav.projects} — ${copy.brand.comingSoonBadge}`,
    description: copy.projects.description,
  });
}

export default async function ProjectsComingSoonPage({ params }: ProjectsComingSoonProps) {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) {
    notFound();
  }

  const copy = getPublicCopy(locale);

  return (
    <section className="bg-surface-secondary py-16 sm:py-24">
      <Container size="narrow">
        <div className="border-brand-accent/40 bg-brand-primary bg-robo-grid-dark text-text-inverse shadow-elevated relative overflow-hidden rounded-2xl border p-8 text-center sm:p-14">
          <div
            aria-hidden="true"
            className="bg-robo-hero-glow pointer-events-none absolute inset-0"
          />
          <div className="relative flex flex-col items-center gap-4">
            <span className="border-brand-accent/45 bg-brand-secondary text-brand-accent flex h-14 w-14 items-center justify-center rounded-2xl border">
              <Layers className="h-6 w-6" aria-hidden="true" />
            </span>
            <Badge variant="accent">{copy.brand.comingSoonBadge}</Badge>
            <p className="type-overline text-brand-accent">{copy.projects.overline}</p>
            <h1 className="type-display-sm text-text-inverse">{copy.projects.title}</h1>
            <p className="type-body-lg text-text-inverse/85 max-w-xl">
              {copy.projects.description}
            </p>
            <p className="type-caption text-text-inverse/70">{copy.projects.note}</p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-3">
              <Button
                asChild
                variant="primary"
                trailingIcon={<ArrowRight className="h-4 w-4 rtl:rotate-180" />}
              >
                <Link href={`/${locale}`}>{copy.projects.cta}</Link>
              </Button>
              <Link
                href={`/${locale}/committees`}
                className="border-brand-accent/50 bg-brand-secondary/80 text-text-inverse hover:border-brand-accent hover:bg-brand-secondary inline-flex h-10 items-center justify-center rounded-md border px-4 text-sm font-medium transition-colors"
              >
                {copy.projects.secondaryCta}
              </Link>
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}

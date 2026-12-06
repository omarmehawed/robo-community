import {
  ArrowRight,
  Bot,
  Calendar,
  Cpu,
  GraduationCap,
  Mic,
  Sparkles,
  Trophy,
  Wrench,
} from "lucide-react";
import { type Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Container, Grid } from "@/components/layouts";
import { PublicPageHero } from "@/components/public";
import { EmptyState, SectionHeader } from "@/components/shared";
import { Badge, Button, Card, CardContent, CardHeader, CardTitle } from "@/components/ui";
import { getPublicCopy, getPublishedEvents } from "@/content/public";
import { formatDate, isSupportedLocale } from "@/i18n";
import { buildPublicMetadata } from "@/lib/seo/metadata";

const ACTIVITY_ICONS = [GraduationCap, Mic, Wrench, Cpu, Bot, Sparkles, Trophy] as const;

interface ActivitiesPageProps {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: ActivitiesPageProps): Promise<Metadata> {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) return {};
  const copy = getPublicCopy(locale);

  return buildPublicMetadata({
    locale,
    path: "/activities",
    title: copy.activities.title,
    description: copy.activities.description,
  });
}

export default async function ActivitiesPage({ params }: ActivitiesPageProps) {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) {
    notFound();
  }

  const copy = getPublicCopy(locale);
  const publishedEvents = getPublishedEvents("all");

  return (
    <div className="flex flex-col">
      <PublicPageHero
        overline={copy.activities.overline}
        title={copy.activities.title}
        description={copy.activities.description}
        actions={
          <>
            <Button
              asChild
              variant="primary"
              trailingIcon={<ArrowRight className="h-4 w-4 rtl:rotate-180" />}
            >
              <Link href={`/${locale}/events`}>{copy.activities.ctaEvents}</Link>
            </Button>
            <Link
              href={`/${locale}/competitions`}
              className="border-brand-accent/50 bg-brand-secondary/80 text-text-inverse hover:border-brand-accent hover:bg-brand-secondary inline-flex h-10 items-center justify-center rounded-md border px-4 text-sm font-medium transition-colors"
            >
              {copy.activities.ctaCompetitions}
            </Link>
          </>
        }
      />

      {/* 7 Activity Tracks */}
      <section className="bg-background py-14 sm:py-16">
        <Container size="dashboard">
          <Grid cols={3} gap="medium">
            {copy.activities.categories.map((cat, idx) => {
              const IconComp = ACTIVITY_ICONS[idx % ACTIVITY_ICONS.length] ?? Cpu;
              return (
                <Card
                  key={cat.title}
                  className="bg-surface-secondary/60 hover:border-brand-accent/50 transition-colors"
                >
                  <CardHeader>
                    <div className="flex items-center justify-between gap-2">
                      <span className="border-brand-accent/35 bg-surface-accent text-brand-primary flex h-10 w-10 items-center justify-center rounded-lg border">
                        <IconComp className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <span className="type-mono text-accent-text text-xs font-semibold">
                        0{idx + 1}
                      </span>
                    </div>
                    <CardTitle className="mt-3">{cat.title}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="type-body-sm text-muted-foreground">{cat.description}</p>
                  </CardContent>
                </Card>
              );
            })}
          </Grid>
        </Container>
      </section>

      {/* Published Public Activities */}
      <section className="border-border bg-surface-secondary border-t py-14 sm:py-16">
        <Container size="dashboard">
          <SectionHeader title={copy.activities.publishedTitle} />
          <div className="mt-6">
            {publishedEvents.length === 0 ? (
              <EmptyState
                icon={<Calendar className="h-5 w-5" />}
                title={copy.activities.publishedEmptyTitle}
                description={copy.activities.publishedEmptyDescription}
              />
            ) : (
              <Grid cols={3} gap="medium">
                {publishedEvents.map((ev) => (
                  <Card key={ev.slug} className="p-5">
                    <div className="flex items-center justify-between gap-2">
                      <Badge variant="accent">{copy.events.statuses[ev.status]}</Badge>
                      <span className="type-caption text-muted-foreground">
                        {formatDate(ev.dateIso, locale)}
                      </span>
                    </div>
                    <h3 className="type-h4 text-brand-primary mt-2">{ev.title[locale]}</h3>
                    <p className="type-body-sm text-muted-foreground mt-1">{ev.summary[locale]}</p>
                    <Button asChild variant="link" size="sm" className="mt-2">
                      <Link href={`/${locale}/events/${ev.slug}`}>{copy.events.viewDetails}</Link>
                    </Button>
                  </Card>
                ))}
              </Grid>
            )}
          </div>
        </Container>
      </section>
    </div>
  );
}

import { Bot, Calendar, Cpu, GraduationCap, Mic, Sparkles, Trophy, Wrench } from "lucide-react";
import { type Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Container, Grid, Stack } from "@/components/layouts";
import { EmptyState, PageHeader, SectionHeader } from "@/components/shared";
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
    <Container size="dashboard" className="py-10">
      <Stack gap="section">
        <PageHeader
          overline={copy.activities.overline}
          title={copy.activities.title}
          description={copy.activities.description}
        />

        <Grid cols={3} gap="medium">
          {copy.activities.categories.map((cat, idx) => {
            const IconComp = ACTIVITY_ICONS[idx % ACTIVITY_ICONS.length] ?? Cpu;
            return (
              <Card key={cat.title}>
                <CardHeader>
                  <span className="bg-surface-secondary text-foreground mb-1 flex h-9 w-9 items-center justify-center rounded-md">
                    <IconComp className="h-4.5 w-4.5" aria-hidden="true" />
                  </span>
                  <CardTitle>{cat.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="type-body-sm text-muted-foreground">{cat.description}</p>
                </CardContent>
              </Card>
            );
          })}
        </Grid>

        <section>
          <SectionHeader title={copy.activities.publishedTitle} />
          <div className="mt-5">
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
                      <Badge variant="info">{copy.events.statuses[ev.status]}</Badge>
                      <span className="type-caption text-muted-foreground">
                        {formatDate(ev.dateIso, locale)}
                      </span>
                    </div>
                    <h3 className="type-h4 text-foreground mt-2">{ev.title[locale]}</h3>
                    <p className="type-body-sm text-muted-foreground mt-1">{ev.summary[locale]}</p>
                    <Button asChild variant="link" size="sm" className="mt-2">
                      <Link href={`/${locale}/events/${ev.slug}`}>{copy.events.viewDetails}</Link>
                    </Button>
                  </Card>
                ))}
              </Grid>
            )}
          </div>
        </section>

        <div className="flex flex-wrap items-center gap-3">
          <Button asChild variant="primary">
            <Link href={`/${locale}/events`}>{copy.activities.ctaEvents}</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href={`/${locale}/competitions`}>{copy.activities.ctaCompetitions}</Link>
          </Button>
        </div>
      </Stack>
    </Container>
  );
}

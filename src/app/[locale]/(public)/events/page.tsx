import { Calendar, MapPin } from "lucide-react";
import { type Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Container, Grid, Stack } from "@/components/layouts";
import { PublicPageHero } from "@/components/public";
import { EmptyState } from "@/components/shared";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui";
import { getPublicCopy, getPublishedEvents, type EventTimeFilter } from "@/content/public";
import { formatDate, isSupportedLocale } from "@/i18n";
import { buildPublicMetadata } from "@/lib/seo/metadata";
import { getPublicPublishedEventsFromDb } from "@/modules/events-server";

export const dynamic = "force-dynamic";

interface EventsPageProps {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ filter?: string }>;
}

export async function generateMetadata({ params }: EventsPageProps): Promise<Metadata> {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) return {};
  const copy = getPublicCopy(locale);

  return buildPublicMetadata({
    locale,
    path: "/events",
    title: copy.events.title,
    description: copy.events.description,
  });
}

function normalizeEventFilter(raw?: string): EventTimeFilter {
  if (raw === "upcoming" || raw === "past") return raw;
  return "all";
}

export default async function EventsPage({ params, searchParams }: EventsPageProps) {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) {
    notFound();
  }

  const { filter: rawFilter } = await searchParams;
  const activeFilter = normalizeEventFilter(rawFilter);
  const copy = getPublicCopy(locale);
  const dbEvents = await getPublicPublishedEventsFromDb();
  const staticEvents = getPublishedEvents("all");
  const now = new Date();
  const isAr = locale === "ar";
  const normalizedDbEvents = dbEvents.map((e) => ({
    slug: e.slug,
    status: (e.startsAt >= now ? "upcoming" : "completed") as "upcoming" | "completed",
    dateIso: e.startsAt.toISOString(),
    title: { en: e.titleEn, ar: e.titleAr },
    summary: { en: e.shortDescriptionEn, ar: e.shortDescriptionAr },
    location: { en: e.locationEn, ar: e.locationAr },
    format: { en: e.format, ar: e.format },
  }));
  const allPublished = [...normalizedDbEvents, ...staticEvents];
  const events = allPublished.filter((e) => {
    if (activeFilter === "upcoming") return e.status === "upcoming";
    if (activeFilter === "past") return e.status !== "upcoming";
    return true;
  });
  void isAr;

  const filterOptions: { id: EventTimeFilter; label: string }[] = [
    { id: "all", label: copy.events.filterAll },
    { id: "upcoming", label: copy.events.filterUpcoming },
    { id: "past", label: copy.events.filterPast },
  ];

  return (
    <div className="flex flex-col">
      <PublicPageHero
        overline={copy.events.overline}
        title={copy.events.title}
        description={copy.events.description}
      />

      <section className="bg-surface-secondary py-14 sm:py-16">
        <Container size="dashboard">
          <Stack gap="large">
            {allPublished.length > 0 ? (
              <div
                className="flex flex-wrap items-center gap-2"
                role="group"
                aria-label={copy.events.title}
              >
                {filterOptions.map((opt) => (
                  <Button
                    key={opt.id}
                    asChild
                    size="sm"
                    variant={activeFilter === opt.id ? "primary" : "outline"}
                  >
                    <Link
                      href={
                        opt.id === "all"
                          ? `/${locale}/events`
                          : `/${locale}/events?filter=${opt.id}`
                      }
                      aria-current={activeFilter === opt.id ? "true" : undefined}
                    >
                      {opt.label}
                    </Link>
                  </Button>
                ))}
              </div>
            ) : null}

            {events.length === 0 ? (
              <EmptyState
                icon={<Calendar className="h-5 w-5" />}
                title={copy.events.emptyTitle}
                description={copy.events.emptyDescription}
              />
            ) : (
              <Grid cols={3} gap="medium">
                {events.map((event) => (
                  <Card key={event.slug} className="flex h-full flex-col">
                    <CardHeader>
                      <div className="flex items-center justify-between gap-2">
                        <Badge
                          variant={
                            event.status === "upcoming"
                              ? "accent"
                              : event.status === "ongoing"
                                ? "success"
                                : event.status === "cancelled"
                                  ? "danger"
                                  : "neutral"
                          }
                        >
                          {copy.events.statuses[event.status]}
                        </Badge>
                        <span className="type-caption text-muted-foreground">
                          {formatDate(event.dateIso, locale)}
                        </span>
                      </div>
                      <CardTitle className="mt-2">{event.title[locale]}</CardTitle>
                      <CardDescription className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>
                          {event.location[locale]} · {event.format[locale]}
                        </span>
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="flex-1">
                      <p className="type-body-sm text-muted-foreground">{event.summary[locale]}</p>
                    </CardContent>
                    <CardFooter className="border-border/60 mt-2 justify-start border-t pt-4">
                      <Button asChild variant="outline" size="sm">
                        <Link href={`/${locale}/events/${event.slug}`}>
                          {copy.events.viewDetails}
                        </Link>
                      </Button>
                    </CardFooter>
                  </Card>
                ))}
              </Grid>
            )}
          </Stack>
        </Container>
      </section>
    </div>
  );
}

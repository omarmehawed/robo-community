import { ArrowLeft, Calendar, MapPin, Tag } from "lucide-react";
import { type Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Container, Grid, Stack } from "@/components/layouts";
import { JsonLd, PublicPageHero, ShareButton } from "@/components/public";
import { Badge, Button, Card, CardContent } from "@/components/ui";
import { getCommitteeBySlug, getPublicCopy, getPublishedEventBySlug } from "@/content/public";
import { formatDate, isSupportedLocale } from "@/i18n";
import { buildPublicMetadata, getBaseUrl } from "@/lib/seo/metadata";
import { getPublicPublishedEventBySlugFromDb } from "@/modules/events-server";

export const dynamic = "force-dynamic";

interface EventDetailPageProps {
  params: Promise<{ locale: string; slug: string }>;
}

async function resolvePublicEvent(slug: string) {
  const dbEvent = await getPublicPublishedEventBySlugFromDb(slug);
  if (dbEvent) {
    const now = new Date();
    return {
      slug: dbEvent.slug,
      status: (dbEvent.startsAt >= now ? "upcoming" : "completed") as "upcoming" | "completed",
      dateIso: dbEvent.startsAt.toISOString(),
      title: { en: dbEvent.titleEn, ar: dbEvent.titleAr },
      summary: { en: dbEvent.shortDescriptionEn, ar: dbEvent.shortDescriptionAr },
      description: { en: dbEvent.descriptionEn, ar: dbEvent.descriptionAr },
      location: { en: dbEvent.locationEn, ar: dbEvent.locationAr },
      format: { en: dbEvent.format, ar: dbEvent.format },
      committeeSlug: undefined as string | undefined,
    };
  }
  return getPublishedEventBySlug(slug) ?? null;
}

export async function generateMetadata({ params }: EventDetailPageProps): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!isSupportedLocale(locale)) return {};
  const event = await resolvePublicEvent(slug);
  if (!event) return {};

  return buildPublicMetadata({
    locale,
    path: `/events/${event.slug}`,
    title: event.title[locale],
    description: event.summary[locale],
  });
}

export default async function EventDetailPage({ params }: EventDetailPageProps) {
  const { locale, slug } = await params;
  if (!isSupportedLocale(locale)) {
    notFound();
  }

  const event = await resolvePublicEvent(slug);
  if (!event) {
    notFound();
  }

  const copy = getPublicCopy(locale);
  const committee = event.committeeSlug ? getCommitteeBySlug(event.committeeSlug) : undefined;
  const baseUrl = getBaseUrl().replace(/\/$/, "");

  const eventJsonLd = {
    "@context": "https://schema.org",
    "@type": "Event",
    name: event.title[locale],
    description: event.summary[locale],
    startDate: event.dateIso,
    url: `${baseUrl}/${locale}/events/${event.slug}`,
  };

  return (
    <div className="flex flex-col">
      <JsonLd data={eventJsonLd} />

      <PublicPageHero
        breadcrumbs={[
          { label: copy.nav.home, href: `/${locale}` },
          { label: copy.nav.events, href: `/${locale}/events` },
          { label: event.title[locale] },
        ]}
        overline={copy.events.statuses[event.status]}
        title={event.title[locale]}
        description={event.summary[locale]}
        actions={
          <ShareButton
            title={event.title[locale]}
            label={copy.events.shareEvent}
            copiedMessage={copy.events.linkCopied}
          />
        }
      />

      <section className="bg-surface-secondary py-14 sm:py-16">
        <Container size="page">
          <Stack gap="large">
            <Grid cols={3} gap="medium">
              <Card className="p-5">
                <div className="text-muted-foreground flex items-center gap-2 text-xs font-medium">
                  <Calendar className="text-accent-text h-4 w-4" aria-hidden="true" />
                  <span>{copy.events.dateLabel}</span>
                </div>
                <p className="text-brand-primary mt-2 text-sm font-semibold">
                  {formatDate(event.dateIso, locale)}
                </p>
              </Card>

              <Card className="p-5">
                <div className="text-muted-foreground flex items-center gap-2 text-xs font-medium">
                  <MapPin className="text-accent-text h-4 w-4" aria-hidden="true" />
                  <span>{copy.events.locationLabel}</span>
                </div>
                <p className="text-brand-primary mt-2 text-sm font-semibold">
                  {event.location[locale]}
                </p>
              </Card>

              <Card className="p-5">
                <div className="text-muted-foreground flex items-center gap-2 text-xs font-medium">
                  <Tag className="text-accent-text h-4 w-4" aria-hidden="true" />
                  <span>{copy.events.formatLabel}</span>
                </div>
                <p className="text-brand-primary mt-2 text-sm font-semibold">
                  {event.format[locale]}
                </p>
              </Card>
            </Grid>

            <Card>
              <CardContent className="flex flex-col gap-4 pt-6">
                <p className="type-body-lg text-brand-secondary">{event.description[locale]}</p>
                {committee ? (
                  <div className="border-border flex items-center gap-2 border-t pt-4">
                    <Badge variant="accent">{committee.abbreviation}</Badge>
                    <Link
                      href={`/${locale}/committees/${committee.slug}`}
                      className="text-accent-text text-sm font-semibold hover:underline"
                    >
                      {committee.name[locale]}
                    </Link>
                  </div>
                ) : null}
              </CardContent>
            </Card>

            <div>
              <Button
                asChild
                variant="outline"
                leadingIcon={<ArrowLeft className="h-4 w-4 rtl:rotate-180" />}
              >
                <Link href={`/${locale}/events`}>{copy.events.backToEvents}</Link>
              </Button>
            </div>
          </Stack>
        </Container>
      </section>
    </div>
  );
}

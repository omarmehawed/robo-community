import { ArrowLeft, Calendar, MapPin, Tag } from "lucide-react";
import { type Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Container, Grid, Stack } from "@/components/layouts";
import { JsonLd, ShareButton } from "@/components/public";
import { PageHeader } from "@/components/shared";
import { Badge, Breadcrumbs, Button, Card, CardContent } from "@/components/ui";
import { getCommitteeBySlug, getPublicCopy, getPublishedEventBySlug } from "@/content/public";
import { formatDate, isSupportedLocale } from "@/i18n";
import { buildPublicMetadata, getBaseUrl } from "@/lib/seo/metadata";

interface EventDetailPageProps {
  params: Promise<{ locale: string; slug: string }>;
}

export async function generateMetadata({ params }: EventDetailPageProps): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!isSupportedLocale(locale)) return {};
  const event = getPublishedEventBySlug(slug);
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

  const event = getPublishedEventBySlug(slug);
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
    <Container size="page" className="py-10">
      <JsonLd data={eventJsonLd} />
      <Stack gap="large">
        <Breadcrumbs
          items={[
            { label: copy.nav.home, href: `/${locale}` },
            { label: copy.nav.events, href: `/${locale}/events` },
            { label: event.title[locale] },
          ]}
        />

        <PageHeader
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

        <Grid cols={3} gap="medium">
          <Card className="p-4">
            <div className="text-muted-foreground flex items-center gap-2 text-xs">
              <Calendar className="h-4 w-4" aria-hidden="true" />
              <span>{copy.events.dateLabel}</span>
            </div>
            <p className="text-foreground mt-1.5 text-sm font-medium">
              {formatDate(event.dateIso, locale)}
            </p>
          </Card>

          <Card className="p-4">
            <div className="text-muted-foreground flex items-center gap-2 text-xs">
              <MapPin className="h-4 w-4" aria-hidden="true" />
              <span>{copy.events.locationLabel}</span>
            </div>
            <p className="text-foreground mt-1.5 text-sm font-medium">{event.location[locale]}</p>
          </Card>

          <Card className="p-4">
            <div className="text-muted-foreground flex items-center gap-2 text-xs">
              <Tag className="h-4 w-4" aria-hidden="true" />
              <span>{copy.events.formatLabel}</span>
            </div>
            <p className="text-foreground mt-1.5 text-sm font-medium">{event.format[locale]}</p>
          </Card>
        </Grid>

        <Card>
          <CardContent className="flex flex-col gap-4 pt-6">
            <p className="type-body-lg text-foreground-secondary">{event.description[locale]}</p>
            {committee ? (
              <div className="flex items-center gap-2 pt-2">
                <Badge variant="neutral">{committee.abbreviation}</Badge>
                <Link
                  href={`/${locale}/committees/${committee.slug}`}
                  className="text-accent-text text-sm font-medium hover:underline"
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
  );
}

import { CheckCircle2, Users } from "lucide-react";
import { type Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Container, Grid, Stack } from "@/components/layouts";
import { JsonLd } from "@/components/public";
import { EmptyState, PageHeader, SectionHeader } from "@/components/shared";
import {
  Avatar,
  Badge,
  Breadcrumbs,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui";
import {
  COMMITTEES,
  getCommitteeBySlug,
  getCommitteeLeadership,
  getPublicCopy,
  getPublishedEvents,
} from "@/content/public";
import { formatDate, isSupportedLocale, SUPPORTED_LOCALES } from "@/i18n";
import { buildPublicMetadata, getBaseUrl } from "@/lib/seo/metadata";

export const dynamicParams = false;

export function generateStaticParams() {
  return SUPPORTED_LOCALES.flatMap((locale) =>
    COMMITTEES.map((committee) => ({ locale, slug: committee.slug })),
  );
}

interface CommitteeDetailPageProps {
  params: Promise<{ locale: string; slug: string }>;
}

export async function generateMetadata({ params }: CommitteeDetailPageProps): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!isSupportedLocale(locale)) return {};
  const committee = getCommitteeBySlug(slug);
  if (!committee) return {};

  return buildPublicMetadata({
    locale,
    path: `/committees/${committee.slug}`,
    title: `${committee.name[locale]} (${committee.abbreviation})`,
    description: committee.shortDescription[locale],
  });
}

export default async function CommitteeDetailPage({ params }: CommitteeDetailPageProps) {
  const { locale, slug } = await params;
  if (!isSupportedLocale(locale)) {
    notFound();
  }

  const committee = getCommitteeBySlug(slug);
  if (!committee) {
    notFound();
  }

  const copy = getPublicCopy(locale);
  const leaders = getCommitteeLeadership(committee.slug);
  const relatedEvents = getPublishedEvents("all").filter(
    (event) => event.committeeSlug === committee.slug,
  );
  const baseUrl = getBaseUrl().replace(/\/$/, "");

  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: copy.nav.home, item: `${baseUrl}/${locale}` },
      {
        "@type": "ListItem",
        position: 2,
        name: copy.nav.committees,
        item: `${baseUrl}/${locale}/committees`,
      },
      {
        "@type": "ListItem",
        position: 3,
        name: committee.name[locale],
        item: `${baseUrl}/${locale}/committees/${committee.slug}`,
      },
    ],
  };

  return (
    <Container size="dashboard" className="py-10">
      <JsonLd data={breadcrumbSchema} />
      <Stack gap="large">
        <Breadcrumbs
          items={[
            { label: copy.nav.home, href: `/${locale}` },
            { label: copy.nav.committees, href: `/${locale}/committees` },
            { label: committee.name[locale] },
          ]}
        />

        <PageHeader
          overline={committee.abbreviation}
          title={committee.name[locale]}
          description={committee.shortDescription[locale]}
        />

        <p className="type-body-lg text-foreground-secondary max-w-3xl">
          {committee.introduction[locale]}
        </p>

        <Grid cols={2} gap="medium">
          <Card>
            <CardHeader>
              <CardTitle>{copy.committees.responsibilitiesLabel}</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="flex flex-col gap-3">
                {committee.responsibilities[locale].map((resp) => (
                  <li
                    key={resp}
                    className="text-foreground-secondary flex items-start gap-2.5 text-sm"
                  >
                    <CheckCircle2
                      className="text-primary mt-0.5 h-4 w-4 shrink-0"
                      aria-hidden="true"
                    />
                    <span>{resp}</span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{copy.committees.focusAreasLabel}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2">
                {committee.focusAreas[locale].map((area) => (
                  <Badge key={area} variant="neutral">
                    {area}
                  </Badge>
                ))}
              </div>
            </CardContent>
          </Card>
        </Grid>

        {/* Committee Leadership (Head & Vice Head ONLY when approved) */}
        <section>
          <SectionHeader title={copy.committees.leadershipTitle} />
          <div className="mt-4">
            {leaders.length === 0 ? (
              <EmptyState
                icon={<Users className="h-5 w-5" />}
                title={copy.committees.leadershipTitle}
                description={copy.committees.leadershipEmpty}
              />
            ) : (
              <Grid cols={2} gap="medium">
                {leaders.map((leader) => (
                  <Card key={leader.id} className="flex items-center gap-4 p-5">
                    <Avatar
                      alt={leader.displayName[locale]}
                      fallback={leader.displayName[locale].slice(0, 2).toUpperCase()}
                      {...(leader.avatarUrl ? { src: leader.avatarUrl } : {})}
                    />
                    <div>
                      <p className="text-foreground font-semibold">{leader.displayName[locale]}</p>
                      <p className="type-caption text-muted-foreground">
                        {copy.leadership.positions[leader.position]}
                      </p>
                    </div>
                  </Card>
                ))}
              </Grid>
            )}
          </div>
        </section>

        {/* Related Public Activities */}
        <section>
          <SectionHeader title={copy.committees.relatedActivitiesTitle} />
          <div className="mt-4">
            {relatedEvents.length === 0 ? (
              <p className="type-body-sm text-muted-foreground">
                {copy.committees.relatedActivitiesEmpty}
              </p>
            ) : (
              <Grid cols={2} gap="medium">
                {relatedEvents.map((event) => (
                  <Card key={event.slug} className="p-5">
                    <p className="type-caption text-muted-foreground">
                      {formatDate(event.dateIso, locale)}
                    </p>
                    <h3 className="type-h4 text-foreground mt-1">{event.title[locale]}</h3>
                    <p className="type-body-sm text-muted-foreground mt-1">
                      {event.summary[locale]}
                    </p>
                    <Button asChild variant="link" size="sm" className="mt-2">
                      <Link href={`/${locale}/events/${event.slug}`}>
                        {copy.events.viewDetails}
                      </Link>
                    </Button>
                  </Card>
                ))}
              </Grid>
            )}
          </div>
        </section>

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <Button asChild variant="outline">
            <Link href={`/${locale}/committees`}>{copy.committees.allCommitteesCta}</Link>
          </Button>
          <Button asChild variant="primary">
            <Link href={`/${locale}/activities`}>{copy.committees.exploreActivitiesCta}</Link>
          </Button>
        </div>
      </Stack>
    </Container>
  );
}

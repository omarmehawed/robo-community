import { ArrowRight, CheckCircle2, Layers, Users } from "lucide-react";
import { type Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Container, Grid } from "@/components/layouts";
import {
  JsonLd,
  PublicPageHero,
  RoboBoardSection,
  type RoboBoardLeaderItem,
} from "@/components/public";
import { EmptyState, SectionHeader } from "@/components/shared";
import { Badge, Button, Card, CardContent, CardHeader, CardTitle } from "@/components/ui";
import {
  COMMITTEES,
  getCommitteeBySlug,
  getCommitteeLeadership,
  getPublicCopy,
  getPublishedEvents,
} from "@/content/public";
import { formatDate, isSupportedLocale, SUPPORTED_LOCALES } from "@/i18n";
import { buildPublicMetadata, getBaseUrl } from "@/lib/seo/metadata";
import { getPublicApprovedLeadershipFromDb } from "@/modules/members-server";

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
  const allDbLeaders = await getPublicApprovedLeadershipFromDb();
  const boardHead: RoboBoardLeaderItem | null =
    allDbLeaders
      .filter((l) => l.position === "board_head")
      .map((l) => ({
        id: l.id,
        profileKey: l.profileKey,
        position: l.position,
        displayName: l.displayName,
        ...(l.bio ? { bio: l.bio } : {}),
        ...(l.avatarUrl ? { avatarUrl: l.avatarUrl } : {}),
      }))[0] ?? null;

  const dbCommitteeLeaders = allDbLeaders.filter((l) => l.committeeSlug === committee.slug);
  const committeeLeaders: readonly RoboBoardLeaderItem[] =
    dbCommitteeLeaders.length > 0
      ? dbCommitteeLeaders.map((l) => ({
          id: l.id,
          profileKey: l.profileKey,
          position: l.position,
          displayName: l.displayName,
          ...(l.bio ? { bio: l.bio } : {}),
          ...(l.committeeSlug ? { committeeSlug: l.committeeSlug } : {}),
          ...(l.avatarUrl ? { avatarUrl: l.avatarUrl } : {}),
        }))
      : getCommitteeLeadership(committee.slug).map((l) => ({
          id: l.id,
          profileKey: l.id,
          position: l.position,
          displayName: l.displayName,
          ...(l.committeeSlug ? { committeeSlug: l.committeeSlug } : {}),
          ...(l.avatarUrl ? { avatarUrl: l.avatarUrl } : {}),
        }));
  const committeeNames = { [committee.slug]: committee.name[locale] };
  const relatedEvents = getPublishedEvents("all").filter(
    (event) => event.committeeSlug === committee.slug,
  );
  const baseUrl = getBaseUrl().replace(/\/$/, "");
  const supportBody =
    committee.category === "technical"
      ? copy.committees.howSupportsTechnical
      : copy.committees.howSupportsOperations;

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
    <div className="flex flex-col">
      <JsonLd data={breadcrumbSchema} />

      <PublicPageHero
        breadcrumbs={[
          { label: copy.nav.home, href: `/${locale}` },
          { label: copy.nav.committees, href: `/${locale}/committees` },
          { label: committee.name[locale] },
        ]}
        overline={committee.abbreviation}
        title={committee.name[locale]}
        description={committee.shortDescription[locale]}
        actions={
          <>
            <Button
              asChild
              variant="primary"
              trailingIcon={<ArrowRight className="h-4 w-4 rtl:rotate-180" />}
            >
              <Link href={`/${locale}/join`}>{copy.committees.joinCta}</Link>
            </Button>
            <Link
              href={`/${locale}/committees`}
              className="border-brand-accent/50 bg-brand-secondary/80 text-text-inverse hover:border-brand-accent hover:bg-brand-secondary inline-flex h-10 items-center justify-center rounded-md border px-4 text-sm font-medium transition-colors"
            >
              {copy.committees.allCommitteesCta}
            </Link>
          </>
        }
      />

      {/* Committee Introduction & Core Responsibilities */}
      <section className="bg-background py-14 sm:py-16">
        <Container size="dashboard" className="flex flex-col gap-10">
          <p className="type-body-lg text-brand-secondary max-w-3xl">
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
                      className="text-brand-secondary flex items-start gap-2.5 text-sm"
                    >
                      <CheckCircle2
                        className="text-accent-text mt-0.5 h-4 w-4 shrink-0"
                        aria-hidden="true"
                      />
                      <span>{resp}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>

            <div className="flex flex-col gap-6">
              <Card>
                <CardHeader>
                  <CardTitle>{copy.committees.focusAreasLabel}</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-wrap gap-2">
                    {committee.focusAreas[locale].map((area) => (
                      <Badge key={area} variant="accent">
                        {area}
                      </Badge>
                    ))}
                  </div>
                </CardContent>
              </Card>

              <Card className="border-brand-accent/35 bg-surface-accent/60">
                <CardHeader>
                  <div className="flex items-center gap-2">
                    <Layers className="text-accent-text h-4.5 w-4.5" aria-hidden="true" />
                    <CardTitle>{copy.committees.howSupportsTitle}</CardTitle>
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="type-body-sm text-brand-secondary">{supportBody}</p>
                </CardContent>
              </Card>
            </div>
          </Grid>
        </Container>
      </section>

      {/* Committee Leadership & Related Activities */}
      <section className="border-border bg-surface-secondary border-t py-14 sm:py-16">
        <Container size="dashboard" className="flex flex-col gap-12">
          <div className="flex flex-col gap-6">
            <SectionHeader
              title={copy.committees.leadershipTitle}
              description={
                locale === "ar"
                  ? "تعرّف على قيادة اللجنة الحالية وتواصل مع فريق الإشراف."
                  : "Meet the current Head and Vice Head leading this committee."
              }
            />

            {boardHead ? (
              <Card className="border-brand-accent/35 bg-brand-primary text-text-inverse flex flex-col items-start justify-between gap-4 p-5 sm:flex-row sm:items-center">
                <div className="flex items-center gap-4">
                  <div className="border-brand-accent/50 bg-brand-secondary h-14 w-14 shrink-0 overflow-hidden rounded-xl border-2">
                    {boardHead.avatarUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={boardHead.avatarUrl}
                        alt={boardHead.displayName[locale]}
                        className="h-full w-full object-cover object-top"
                      />
                    ) : (
                      <div className="text-brand-accent flex h-full w-full items-center justify-center text-base font-bold">
                        {boardHead.displayName[locale].slice(0, 2).toUpperCase()}
                      </div>
                    )}
                  </div>
                  <div className="text-start">
                    <p className="text-brand-accent text-xs font-semibold tracking-wide uppercase">
                      {locale === "ar" ? "إشراف مجلس الإدارة" : "Board Oversight"} ·{" "}
                      {copy.leadership.positions[boardHead.position]}
                    </p>
                    <p className="text-text-inverse mt-0.5 text-base font-bold">
                      {boardHead.displayName[locale]}
                    </p>
                  </div>
                </div>
                <Button asChild variant="secondary" size="sm">
                  <Link
                    href={`/${locale}/leadership/${encodeURIComponent(boardHead.profileKey)}`}
                    className="gap-1.5"
                  >
                    <span>{locale === "ar" ? "عرض التفاصيل" : "View Details"}</span>
                    <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" aria-hidden="true" />
                  </Link>
                </Button>
              </Card>
            ) : null}

            {committeeLeaders.length === 0 ? (
              <EmptyState
                icon={<Users className="h-5 w-5" />}
                title={copy.committees.leadershipTitle}
                description={copy.committees.leadershipEmpty}
              />
            ) : (
              <RoboBoardSection
                leaders={committeeLeaders}
                locale={locale}
                positionLabels={copy.leadership.positions}
                committeeNames={committeeNames}
                emptyText={copy.committees.leadershipEmpty}
                columns={2}
              />
            )}
          </div>

          <div>
            <SectionHeader title={copy.committees.relatedActivitiesTitle} />
            <div className="mt-5">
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
                      <h3 className="type-h4 text-brand-primary mt-1">{event.title[locale]}</h3>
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
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Button asChild variant="outline">
              <Link href={`/${locale}/committees`}>{copy.committees.allCommitteesCta}</Link>
            </Button>
            <Button asChild variant="secondary">
              <Link href={`/${locale}/activities`}>{copy.committees.exploreActivitiesCta}</Link>
            </Button>
            <Button asChild variant="primary">
              <Link href={`/${locale}/join`}>{copy.committees.joinCta}</Link>
            </Button>
          </div>
        </Container>
      </section>
    </div>
  );
}

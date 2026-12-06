import { type Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Container, Grid, Stack } from "@/components/layouts";
import { CommitteeCard } from "@/components/public";
import { PageHeader, SectionHeader } from "@/components/shared";
import { Alert, Badge, Button, Card, CardContent, CardHeader, CardTitle } from "@/components/ui";
import { getCommittees, getPublicCopy, getRecruitmentConfig } from "@/content/public";
import { isSupportedLocale } from "@/i18n";
import { buildPublicMetadata } from "@/lib/seo/metadata";

interface JoinPageProps {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: JoinPageProps): Promise<Metadata> {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) return {};
  const copy = getPublicCopy(locale);

  return buildPublicMetadata({
    locale,
    path: "/join",
    title: copy.nav.join,
    description: copy.join.description,
  });
}

export default async function JoinPage({ params }: JoinPageProps) {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) {
    notFound();
  }

  const copy = getPublicCopy(locale);
  const recruitment = getRecruitmentConfig();
  const committees = getCommittees();

  return (
    <Container size="dashboard" className="py-10">
      <Stack gap="section">
        <PageHeader
          overline={copy.join.overline}
          title={copy.join.title}
          description={copy.join.description}
        />

        {/* Configurable Recruitment Availability Notice (no fake Apply form in Phase 3) */}
        <Card variant="highlighted">
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <CardTitle>{copy.join.statusTitle}</CardTitle>
              <Badge
                variant={
                  recruitment.status === "open"
                    ? "success"
                    : recruitment.status === "announced"
                      ? "info"
                      : "neutral"
                }
              >
                {copy.join.statuses[recruitment.status]}
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <p className="type-body-md text-foreground-secondary">{recruitment.note[locale]}</p>
            <Alert variant="info">{copy.join.channelNotice}</Alert>
            <div className="flex flex-wrap gap-3">
              <Button asChild variant="outline">
                <Link href={`/${locale}/contact`}>{copy.join.contactCta}</Link>
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* What Joining Means */}
        <section>
          <SectionHeader title={copy.join.meaningTitle} />
          <Grid cols={3} gap="medium" className="mt-5">
            {copy.join.themes.map((theme) => (
              <Card key={theme.title}>
                <CardHeader>
                  <CardTitle>{theme.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="type-body-sm text-muted-foreground">{theme.description}</p>
                </CardContent>
              </Card>
            ))}
          </Grid>
        </section>

        {/* Explore 7 Committees */}
        <section>
          <SectionHeader
            title={copy.join.committeesTitle}
            actions={
              <Button asChild variant="outline" size="sm">
                <Link href={`/${locale}/committees`}>{copy.join.committeesCta}</Link>
              </Button>
            }
          />
          <Grid cols={3} gap="medium" className="mt-5">
            {committees.map((committee) => (
              <CommitteeCard
                key={committee.slug}
                committee={committee}
                locale={locale}
                ctaLabel={copy.committees.exploreCta}
              />
            ))}
          </Grid>
        </section>
      </Stack>
    </Container>
  );
}

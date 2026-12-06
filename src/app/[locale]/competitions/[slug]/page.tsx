import { ArrowLeft, Calendar, Tag, Trophy } from "lucide-react";
import { type Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Container, Grid, Stack } from "@/components/layouts";
import { ShareButton } from "@/components/public";
import { PageHeader } from "@/components/shared";
import { Breadcrumbs, Button, Card, CardContent } from "@/components/ui";
import { getPublicCopy, getPublishedCompetitionBySlug } from "@/content/public";
import { isSupportedLocale } from "@/i18n";
import { buildPublicMetadata } from "@/lib/seo/metadata";

interface CompetitionDetailPageProps {
  params: Promise<{ locale: string; slug: string }>;
}

export async function generateMetadata({ params }: CompetitionDetailPageProps): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!isSupportedLocale(locale)) return {};
  const comp = getPublishedCompetitionBySlug(slug);
  if (!comp) return {};

  return buildPublicMetadata({
    locale,
    path: `/competitions/${comp.slug}`,
    title: comp.name[locale],
    description: comp.summary[locale],
  });
}

export default async function CompetitionDetailPage({ params }: CompetitionDetailPageProps) {
  const { locale, slug } = await params;
  if (!isSupportedLocale(locale)) {
    notFound();
  }

  const comp = getPublishedCompetitionBySlug(slug);
  if (!comp) {
    notFound();
  }

  const copy = getPublicCopy(locale);

  return (
    <Container size="page" className="py-10">
      <Stack gap="large">
        <Breadcrumbs
          items={[
            { label: copy.nav.home, href: `/${locale}` },
            { label: copy.nav.competitions, href: `/${locale}/competitions` },
            { label: comp.name[locale] },
          ]}
        />

        <PageHeader
          overline={copy.competitions.statuses[comp.status]}
          title={comp.name[locale]}
          description={comp.summary[locale]}
          actions={
            <ShareButton
              title={comp.name[locale]}
              label={copy.competitions.shareCompetition}
              copiedMessage={copy.competitions.linkCopied}
            />
          }
        />

        <Grid cols={3} gap="medium">
          <Card className="p-4">
            <div className="text-muted-foreground flex items-center gap-2 text-xs">
              <Tag className="h-4 w-4" aria-hidden="true" />
              <span>{copy.competitions.categoryLabel}</span>
            </div>
            <p className="text-foreground mt-1.5 text-sm font-medium">{comp.category[locale]}</p>
          </Card>

          <Card className="p-4">
            <div className="text-muted-foreground flex items-center gap-2 text-xs">
              <Calendar className="h-4 w-4" aria-hidden="true" />
              <span>{copy.competitions.seasonLabel}</span>
            </div>
            <p className="text-foreground mt-1.5 text-sm font-medium">{comp.season}</p>
          </Card>

          <Card className="p-4">
            <div className="text-muted-foreground flex items-center gap-2 text-xs">
              <Trophy className="h-4 w-4" aria-hidden="true" />
              <span>{copy.competitions.statusLabel}</span>
            </div>
            <p className="text-foreground mt-1.5 text-sm font-medium">
              {copy.competitions.statuses[comp.status]}
            </p>
          </Card>
        </Grid>

        <Card>
          <CardContent className="flex flex-col gap-4 pt-6">
            <p className="type-body-lg text-foreground-secondary">{comp.description[locale]}</p>
            {comp.verifiedResult ? (
              <div className="border-border-subtle bg-surface-secondary rounded-md border p-4">
                <p className="type-caption text-muted-foreground font-semibold">
                  {copy.competitions.resultLabel}
                </p>
                <p className="text-foreground mt-1 text-sm font-medium">
                  {comp.verifiedResult[locale]}
                </p>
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
            <Link href={`/${locale}/competitions`}>{copy.competitions.backToCompetitions}</Link>
          </Button>
        </div>
      </Stack>
    </Container>
  );
}

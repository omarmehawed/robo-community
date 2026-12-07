import { ArrowLeft, Calendar, Tag, Trophy } from "lucide-react";
import { type Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Container, Grid, Stack } from "@/components/layouts";
import { PublicPageHero, ShareButton } from "@/components/public";
import { Button, Card, CardContent } from "@/components/ui";
import { getPublicCopy, getPublishedCompetitionBySlug } from "@/content/public";
import { isSupportedLocale } from "@/i18n";
import { buildPublicMetadata } from "@/lib/seo/metadata";
import { getPublicPublishedCompetitionBySlugFromDb } from "@/modules/competitions-server";

export const dynamic = "force-dynamic";

interface CompetitionDetailPageProps {
  params: Promise<{ locale: string; slug: string }>;
}

async function resolvePublicCompetition(slug: string) {
  const dbComp = await getPublicPublishedCompetitionBySlugFromDb(slug);
  if (dbComp) {
    const mappedStatus: "upcoming" | "open" | "ongoing" | "completed" =
      dbComp.status === "REGISTRATION_OPEN"
        ? "open"
        : dbComp.status === "ONGOING" || dbComp.status === "SELECTION_IN_PROGRESS"
          ? "ongoing"
          : dbComp.status === "COMPLETED"
            ? "completed"
            : "upcoming";
    const firstResult = dbComp.results[0];
    return {
      slug: dbComp.slug,
      name: { en: dbComp.titleEn, ar: dbComp.titleAr },
      summary: { en: dbComp.shortDescriptionEn, ar: dbComp.shortDescriptionAr },
      description: { en: dbComp.descriptionEn, ar: dbComp.descriptionAr },
      category: { en: dbComp.category, ar: dbComp.category },
      season: String(new Date(dbComp.startsAt).getFullYear()),
      status: mappedStatus,
      verifiedResult: firstResult
        ? {
            en: [firstResult.resultTitleEn, firstResult.awardNameEn].filter(Boolean).join(" — "),
            ar: [firstResult.resultTitleAr, firstResult.awardNameAr].filter(Boolean).join(" — "),
          }
        : undefined,
      publicStages: dbComp.stages,
      publicRules: { en: dbComp.rulesEn, ar: dbComp.rulesAr },
      publicEligibility: { en: dbComp.eligibilityEn, ar: dbComp.eligibilityAr },
    };
  }
  const staticComp = getPublishedCompetitionBySlug(slug);
  if (!staticComp) return null;
  return {
    ...staticComp,
    publicStages: [] as Array<{
      id: string;
      sortOrder: number;
      titleEn: string;
      titleAr: string;
      status: string;
    }>,
    publicRules: { en: null as string | null, ar: null as string | null },
    publicEligibility: { en: null as string | null, ar: null as string | null },
  };
}

export async function generateMetadata({ params }: CompetitionDetailPageProps): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!isSupportedLocale(locale)) return {};
  const comp = await resolvePublicCompetition(slug);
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

  const comp = await resolvePublicCompetition(slug);
  if (!comp) {
    notFound();
  }

  const copy = getPublicCopy(locale);

  return (
    <div className="flex flex-col">
      <PublicPageHero
        breadcrumbs={[
          { label: copy.nav.home, href: `/${locale}` },
          { label: copy.nav.competitions, href: `/${locale}/competitions` },
          { label: comp.name[locale] },
        ]}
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

      <section className="bg-surface-secondary py-14 sm:py-16">
        <Container size="page">
          <Stack gap="large">
            <Grid cols={3} gap="medium">
              <Card className="p-5">
                <div className="text-muted-foreground flex items-center gap-2 text-xs font-medium">
                  <Tag className="text-accent-text h-4 w-4" aria-hidden="true" />
                  <span>{copy.competitions.categoryLabel}</span>
                </div>
                <p className="text-brand-primary mt-2 text-sm font-semibold">
                  {comp.category[locale]}
                </p>
              </Card>

              <Card className="p-5">
                <div className="text-muted-foreground flex items-center gap-2 text-xs font-medium">
                  <Calendar className="text-accent-text h-4 w-4" aria-hidden="true" />
                  <span>{copy.competitions.seasonLabel}</span>
                </div>
                <p className="text-brand-primary mt-2 text-sm font-semibold">{comp.season}</p>
              </Card>

              <Card className="p-5">
                <div className="text-muted-foreground flex items-center gap-2 text-xs font-medium">
                  <Trophy className="text-accent-text h-4 w-4" aria-hidden="true" />
                  <span>{copy.competitions.statusLabel}</span>
                </div>
                <p className="text-brand-primary mt-2 text-sm font-semibold">
                  {copy.competitions.statuses[comp.status]}
                </p>
              </Card>
            </Grid>

            <Card>
              <CardContent className="flex flex-col gap-4 pt-6">
                <p className="type-body-lg text-brand-secondary">{comp.description[locale]}</p>
                {comp.verifiedResult ? (
                  <div className="border-brand-accent/35 bg-surface-accent/60 rounded-lg border p-4">
                    <p className="type-caption text-accent-text font-semibold">
                      {copy.competitions.resultLabel}
                    </p>
                    <p className="text-brand-primary mt-1 text-sm font-semibold">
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
      </section>
    </div>
  );
}

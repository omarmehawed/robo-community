import { Trophy } from "lucide-react";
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
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui";
import {
  getPublicCopy,
  getPublishedCompetitions,
  type CompetitionStatusFilter,
} from "@/content/public";
import { isSupportedLocale } from "@/i18n";
import { buildPublicMetadata } from "@/lib/seo/metadata";
import { getPublicPublishedCompetitionsFromDb } from "@/modules/competitions-server";

export const dynamic = "force-dynamic";

interface CompetitionsPageProps {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ filter?: string }>;
}

export async function generateMetadata({ params }: CompetitionsPageProps): Promise<Metadata> {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) return {};
  const copy = getPublicCopy(locale);

  return buildPublicMetadata({
    locale,
    path: "/competitions",
    title: copy.competitions.title,
    description: copy.competitions.description,
  });
}

function normalizeFilter(raw?: string): CompetitionStatusFilter {
  if (raw === "upcoming" || raw === "ongoing" || raw === "completed") return raw;
  return "all";
}

export default async function CompetitionsPage({ params, searchParams }: CompetitionsPageProps) {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) {
    notFound();
  }

  const { filter: rawFilter } = await searchParams;
  const activeFilter = normalizeFilter(rawFilter);
  const copy = getPublicCopy(locale);
  const dbComps = await getPublicPublishedCompetitionsFromDb();
  const staticComps = getPublishedCompetitions("all");
  const mapDbStatus = (status: string): "upcoming" | "open" | "ongoing" | "completed" => {
    if (status === "REGISTRATION_OPEN") return "open";
    if (status === "ONGOING" || status === "SELECTION_IN_PROGRESS") return "ongoing";
    if (status === "COMPLETED") return "completed";
    return "upcoming";
  };
  const normalizedDb = dbComps.map((c) => ({
    slug: c.slug,
    name: { en: c.titleEn, ar: c.titleAr },
    summary: { en: c.shortDescriptionEn, ar: c.shortDescriptionAr },
    category: { en: c.category, ar: c.category },
    season: String(new Date(c.startsAt).getFullYear()),
    status: mapDbStatus(c.status),
  }));
  const allPublished = [...normalizedDb, ...staticComps];
  const competitions = allPublished.filter((c) => {
    if (activeFilter === "all") return true;
    if (activeFilter === "upcoming") return c.status === "upcoming" || c.status === "open";
    return c.status === activeFilter;
  });

  const filterOptions: { id: CompetitionStatusFilter; label: string }[] = [
    { id: "all", label: copy.competitions.filterAll },
    { id: "upcoming", label: copy.competitions.filterUpcoming },
    { id: "ongoing", label: copy.competitions.filterOngoing },
    { id: "completed", label: copy.competitions.filterCompleted },
  ];

  return (
    <div className="flex flex-col">
      <PublicPageHero
        overline={copy.competitions.overline}
        title={copy.competitions.title}
        description={copy.competitions.description}
      />

      <section className="bg-surface-secondary py-14 sm:py-16">
        <Container size="dashboard">
          <Stack gap="large">
            {allPublished.length > 0 ? (
              <div
                className="flex flex-wrap items-center gap-2"
                role="group"
                aria-label={copy.competitions.title}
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
                          ? `/${locale}/competitions`
                          : `/${locale}/competitions?filter=${opt.id}`
                      }
                    >
                      {opt.label}
                    </Link>
                  </Button>
                ))}
              </div>
            ) : null}

            {competitions.length === 0 ? (
              <EmptyState
                icon={<Trophy className="h-5 w-5" />}
                title={copy.competitions.emptyTitle}
                description={copy.competitions.emptyDescription}
              />
            ) : (
              <Grid cols={3} gap="medium">
                {competitions.map((comp) => (
                  <Card key={comp.slug} className="flex h-full flex-col">
                    <CardHeader>
                      <div className="flex items-center justify-between gap-2">
                        <Badge variant="neutral">{comp.category[locale]}</Badge>
                        <Badge variant="accent">{copy.competitions.statuses[comp.status]}</Badge>
                      </div>
                      <CardTitle className="mt-2">{comp.name[locale]}</CardTitle>
                      <p className="type-mono text-muted-foreground text-xs">{comp.season}</p>
                    </CardHeader>
                    <CardContent className="flex-1">
                      <p className="type-body-sm text-muted-foreground">{comp.summary[locale]}</p>
                    </CardContent>
                    <CardFooter className="border-border/60 mt-2 justify-start border-t pt-4">
                      <Button asChild variant="outline" size="sm">
                        <Link href={`/${locale}/competitions/${comp.slug}`}>
                          {copy.competitions.viewDetails}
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

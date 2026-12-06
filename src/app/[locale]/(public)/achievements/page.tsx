import { Award } from "lucide-react";
import { type Metadata } from "next";
import { notFound } from "next/navigation";
import { Container, Grid, Stack } from "@/components/layouts";
import { PublicPageHero } from "@/components/public";
import { EmptyState } from "@/components/shared";
import { Alert, Badge, Card, CardContent, CardHeader, CardTitle } from "@/components/ui";
import { getPublicAchievements, getPublicCopy } from "@/content/public";
import { isSupportedLocale } from "@/i18n";
import { buildPublicMetadata } from "@/lib/seo/metadata";
import { getPublicApprovedAchievementsFromDb } from "@/modules/points-server";

export const dynamic = "force-dynamic";

interface AchievementsPageProps {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: AchievementsPageProps): Promise<Metadata> {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) return {};
  const copy = getPublicCopy(locale);

  return buildPublicMetadata({
    locale,
    path: "/achievements",
    title: copy.achievements.title,
    description: copy.achievements.description,
  });
}

export default async function AchievementsPage({ params }: AchievementsPageProps) {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) {
    notFound();
  }

  const copy = getPublicCopy(locale);
  const staticAchievements = getPublicAchievements();
  const dbAchievements = await getPublicApprovedAchievementsFromDb();
  const isAr = locale === "ar";
  const hasAny = dbAchievements.length > 0 || staticAchievements.length > 0;

  return (
    <div className="flex flex-col">
      <PublicPageHero
        overline={copy.achievements.overline}
        title={copy.achievements.title}
        description={copy.achievements.description}
      />

      <section className="bg-surface-secondary py-14 sm:py-16">
        <Container size="dashboard">
          <Stack gap="large">
            <Alert variant="info">{copy.achievements.privacyNote}</Alert>

            {!hasAny ? (
              <EmptyState
                icon={<Award className="h-5 w-5" />}
                title={copy.achievements.emptyTitle}
                description={copy.achievements.emptyDescription}
              />
            ) : (
              <Grid cols={3} gap="medium">
                {dbAchievements.map((item) => (
                  <Card key={item.id}>
                    <CardHeader>
                      <div className="flex items-center justify-between gap-2">
                        <Badge variant="accent">{item.category}</Badge>
                        <span className="type-mono text-muted-foreground text-xs">
                          {new Date(item.achievedAt).getFullYear()}
                        </span>
                      </div>
                      <CardTitle className="mt-2">{isAr ? item.titleAr : item.titleEn}</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="type-body-sm text-muted-foreground">
                        {isAr ? item.descriptionAr : item.descriptionEn}
                      </p>
                    </CardContent>
                  </Card>
                ))}
                {staticAchievements.map((item) => (
                  <Card key={item.id}>
                    <CardHeader>
                      <div className="flex items-center justify-between gap-2">
                        <Badge variant="accent">
                          {copy.achievements.categories[item.category]}
                        </Badge>
                        <span className="type-mono text-muted-foreground text-xs">{item.year}</span>
                      </div>
                      <CardTitle className="mt-2">{item.title[locale]}</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="type-body-sm text-muted-foreground">
                        {item.description[locale]}
                      </p>
                    </CardContent>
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

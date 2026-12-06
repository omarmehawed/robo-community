import { ArrowRight, CheckCircle2, Compass, Cpu, GraduationCap, Users } from "lucide-react";
import { type Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Container, Grid } from "@/components/layouts";
import { CommitteeCard, PublicPageHero } from "@/components/public";
import { SectionHeader } from "@/components/shared";
import { Alert, Badge, Button, Card, CardContent, CardHeader, CardTitle } from "@/components/ui";
import { getCommittees, getPublicCopy, getRecruitmentConfig } from "@/content/public";
import { isSupportedLocale } from "@/i18n";
import { buildPublicMetadata } from "@/lib/seo/metadata";
import { getActivePublicRecruitmentCycle } from "@/modules/recruitment-server";

export const dynamic = "force-dynamic";

const JOIN_THEME_ICONS = [GraduationCap, Users, Cpu, Compass, CheckCircle2] as const;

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
  const activeCycle = await getActivePublicRecruitmentCycle();
  const effectiveStatus = activeCycle ? "open" : recruitment.status;
  const isAr = locale === "ar";

  return (
    <div className="flex flex-col">
      <PublicPageHero
        overline={copy.join.overline}
        title={copy.join.title}
        description={copy.join.description}
        actions={
          <>
            <Button
              asChild
              variant="primary"
              trailingIcon={<ArrowRight className="h-4 w-4 rtl:rotate-180" />}
            >
              <Link href={`/${locale}/committees`}>{copy.join.committeesCta}</Link>
            </Button>
            <Link
              href={`/${locale}/contact`}
              className="border-brand-accent/50 bg-brand-secondary/80 text-text-inverse hover:border-brand-accent hover:bg-brand-secondary inline-flex h-10 items-center justify-center rounded-md border px-4 text-sm font-medium transition-colors"
            >
              {copy.join.contactCta}
            </Link>
          </>
        }
      />

      {/* Recruitment Availability Status */}
      <section className="bg-background py-14 sm:py-16">
        <Container size="dashboard">
          <Card variant="highlighted" className="border-brand-accent/40 overflow-hidden">
            <div aria-hidden="true" className="bg-brand-accent h-1 w-full" />
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <CardTitle>
                  {activeCycle
                    ? isAr
                      ? activeCycle.cycle.titleAr
                      : activeCycle.cycle.titleEn
                    : copy.join.statusTitle}
                </CardTitle>
                <Badge
                  variant={
                    effectiveStatus === "open"
                      ? "success"
                      : effectiveStatus === "announced"
                        ? "accent"
                        : "neutral"
                  }
                >
                  {copy.join.statuses[effectiveStatus]}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <p className="type-body-md text-brand-secondary">
                {activeCycle
                  ? isAr
                    ? (activeCycle.cycle.descriptionAr ?? recruitment.note[locale])
                    : (activeCycle.cycle.descriptionEn ?? recruitment.note[locale])
                  : recruitment.note[locale]}
              </p>
              <Alert variant="info">{copy.join.channelNotice}</Alert>
              <div className="flex flex-wrap gap-3 pt-1">
                {activeCycle ? (
                  <Button
                    asChild
                    variant="primary"
                    trailingIcon={<ArrowRight className="h-4 w-4 rtl:rotate-180" />}
                  >
                    <Link href={`/${locale}/join/apply`}>{isAr ? "قدّم الآن" : "Apply Now"}</Link>
                  </Button>
                ) : null}
                <Button asChild variant="outline">
                  <Link href={`/${locale}/contact`}>{copy.join.contactCta}</Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        </Container>
      </section>

      {/* What Joining ROBO Means */}
      <section className="border-border bg-surface-secondary border-y py-14 sm:py-16">
        <Container size="dashboard">
          <SectionHeader title={copy.join.meaningTitle} />
          <Grid cols={3} gap="medium" className="mt-6">
            {copy.join.themes.map((theme, idx) => {
              const IconComp = JOIN_THEME_ICONS[idx % JOIN_THEME_ICONS.length] ?? CheckCircle2;
              return (
                <Card key={theme.title}>
                  <CardHeader>
                    <span className="border-brand-accent/35 bg-surface-accent text-brand-primary mb-1 flex h-10 w-10 items-center justify-center rounded-lg border">
                      <IconComp className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <CardTitle>{theme.title}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="type-body-sm text-muted-foreground">{theme.description}</p>
                  </CardContent>
                </Card>
              );
            })}
          </Grid>
        </Container>
      </section>

      {/* Explore All 7 Committees */}
      <section className="bg-background py-14 sm:py-16">
        <Container size="dashboard">
          <SectionHeader
            title={copy.join.committeesTitle}
            actions={
              <Button asChild variant="secondary" size="sm">
                <Link href={`/${locale}/committees`}>{copy.join.committeesCta}</Link>
              </Button>
            }
          />
          <Grid cols={3} gap="medium" className="mt-6">
            {committees.map((committee) => (
              <CommitteeCard
                key={committee.slug}
                committee={committee}
                locale={locale}
                ctaLabel={copy.committees.exploreCta}
              />
            ))}
          </Grid>
        </Container>
      </section>
    </div>
  );
}

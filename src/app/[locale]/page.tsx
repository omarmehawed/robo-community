import {
  ArrowRight,
  Award,
  Bot,
  Calendar,
  CircuitBoard,
  Code2,
  Cpu,
  Handshake,
  Lightbulb,
  Trophy,
  Users,
  Wrench,
} from "lucide-react";
import { type Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Container, Grid, Stack } from "@/components/layouts";
import { CommitteeCard } from "@/components/public";
import { EmptyState, SectionHeader } from "@/components/shared";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  Separator,
} from "@/components/ui";
import {
  getApprovedPartners,
  getCommittees,
  getPublicAchievements,
  getPublicCopy,
  getPublicLeadership,
  getPublishedCompetitions,
  getPublishedEvents,
} from "@/content/public";
import { formatDate, isSupportedLocale } from "@/i18n";
import { buildPublicMetadata } from "@/lib/seo/metadata";

const FOCUS_ICONS = {
  robotics: Bot,
  engineering: Wrench,
  software: Code2,
  hardware: CircuitBoard,
  embedded: Cpu,
  innovation: Lightbulb,
} as const;

interface HomePageProps {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: HomePageProps): Promise<Metadata> {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) return {};
  const copy = getPublicCopy(locale);

  return buildPublicMetadata({
    locale,
    path: "",
    title: `${copy.brand.platform} — ${copy.home.hero.headline}`,
    description: copy.home.hero.description,
  });
}

export default async function HomePage({ params }: HomePageProps) {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) {
    notFound();
  }

  const copy = getPublicCopy(locale);
  const committees = getCommittees();
  const events = getPublishedEvents("upcoming").slice(0, 3);
  const competitions = getPublishedCompetitions("all").slice(0, 3);
  const achievements = getPublicAchievements().slice(0, 3);
  const leadership = getPublicLeadership().slice(0, 4);
  const partners = getApprovedPartners().slice(0, 6);

  return (
    <div className="flex flex-col">
      {/* 1. Hero Section */}
      <section className="border-border-subtle bg-surface-secondary/60 border-b py-14 sm:py-20">
        <Container size="dashboard">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,0.75fr)]">
            <div className="flex flex-col items-start gap-5 text-start">
              <Badge variant="neutral">{copy.home.hero.overline}</Badge>
              <h1 className="type-display-lg text-foreground">{copy.home.hero.headline}</h1>
              <p className="type-body-lg text-foreground-secondary max-w-2xl">
                {copy.home.hero.description}
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Button
                  asChild
                  size="lg"
                  variant="primary"
                  trailingIcon={<ArrowRight className="h-4 w-4 rtl:rotate-180" />}
                >
                  <Link href={`/${locale}/about`}>{copy.home.hero.primaryCta}</Link>
                </Button>
                <Button asChild size="lg" variant="outline">
                  <Link href={`/${locale}/committees`}>{copy.home.hero.secondaryCta}</Link>
                </Button>
              </div>
            </div>

            {/* Technical Engineering Summary Panel (no fake stats or fictional photos) */}
            <Card className="p-6">
              <div className="flex flex-col gap-4">
                <p className="type-overline text-muted-foreground">{copy.brand.platform}</p>
                <p className="type-h3 text-foreground">{copy.brand.tagline}</p>
                <Separator />
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div className="border-border-subtle bg-surface-secondary rounded-md border p-3">
                    <p className="type-mono text-muted-foreground">07</p>
                    <p className="text-foreground mt-1 font-medium">{copy.nav.committees}</p>
                  </div>
                  <div className="border-border-subtle bg-surface-secondary rounded-md border p-3">
                    <p className="type-mono text-muted-foreground">EN · AR</p>
                    <p className="text-foreground mt-1 font-medium">
                      {locale === "ar" ? "ثنائي اللغة" : "Bilingual"}
                    </p>
                  </div>
                </div>
                <p className="type-caption text-muted-foreground">{copy.brand.footerDescription}</p>
              </div>
            </Card>
          </div>
        </Container>
      </section>

      <Container size="dashboard" className="py-14">
        <Stack gap="section">
          {/* 2. ROBO Introduction */}
          <section className="border-border-subtle bg-surface grid grid-cols-1 items-center gap-6 rounded-xl border p-6 sm:p-8 lg:grid-cols-[minmax(0,1fr)_auto]">
            <div className="flex flex-col gap-2 text-start">
              <p className="type-overline text-accent">{copy.home.intro.overline}</p>
              <h2 className="type-h2 text-foreground">{copy.home.intro.title}</h2>
              <p className="type-body-md text-muted-foreground max-w-3xl">{copy.home.intro.body}</p>
            </div>
            <Button
              asChild
              variant="outline"
              trailingIcon={<ArrowRight className="h-4 w-4 rtl:rotate-180" />}
            >
              <Link href={`/${locale}/about`}>{copy.home.intro.cta}</Link>
            </Button>
          </section>

          {/* 3. Community Focus Areas */}
          <section>
            <SectionHeader
              title={copy.home.focus.title}
              description={copy.home.focus.description}
            />
            <Grid cols={3} gap="medium" className="mt-6">
              {copy.home.focus.items.map((item) => {
                const IconComp = FOCUS_ICONS[item.id as keyof typeof FOCUS_ICONS] ?? Cpu;
                return (
                  <Card key={item.id}>
                    <CardHeader>
                      <span className="bg-surface-secondary text-foreground mb-1 flex h-9 w-9 items-center justify-center rounded-md">
                        <IconComp className="h-4.5 w-4.5" aria-hidden="true" />
                      </span>
                      <CardTitle>{item.title}</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="type-body-sm text-muted-foreground">{item.description}</p>
                    </CardContent>
                  </Card>
                );
              })}
            </Grid>
          </section>

          {/* 4. What We Do */}
          <section>
            <SectionHeader
              title={copy.home.whatWeDo.title}
              description={copy.home.whatWeDo.description}
              actions={
                <Button asChild variant="outline" size="sm">
                  <Link href={`/${locale}/activities`}>{copy.home.whatWeDo.cta}</Link>
                </Button>
              }
            />
            <Grid cols={3} gap="medium" className="mt-6">
              {copy.home.whatWeDo.items.map((item) => (
                <Card key={item.title} variant="flat" className="bg-surface-secondary/45">
                  <CardHeader>
                    <CardTitle>{item.title}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="type-body-sm text-muted-foreground">{item.description}</p>
                  </CardContent>
                </Card>
              ))}
            </Grid>
          </section>

          {/* 5. Committees Preview (all 7 committees) */}
          <section>
            <SectionHeader
              title={copy.home.committees.title}
              description={copy.home.committees.description}
              actions={
                <Button asChild variant="outline" size="sm">
                  <Link href={`/${locale}/committees`}>{copy.home.committees.sectionCta}</Link>
                </Button>
              }
            />
            <Grid cols={3} gap="medium" className="mt-6">
              {committees.map((committee) => (
                <CommitteeCard
                  key={committee.slug}
                  committee={committee}
                  locale={locale}
                  ctaLabel={copy.home.committees.cardCta}
                />
              ))}
            </Grid>
          </section>

          {/* 6. Events Preview */}
          <section>
            <SectionHeader
              title={copy.home.events.title}
              description={copy.home.events.description}
              actions={
                <Button asChild variant="outline" size="sm">
                  <Link href={`/${locale}/events`}>{copy.home.events.sectionCta}</Link>
                </Button>
              }
            />
            <div className="mt-6">
              {events.length === 0 ? (
                <EmptyState
                  icon={<Calendar className="h-5 w-5" />}
                  title={copy.home.events.emptyTitle}
                  description={copy.home.events.emptyDescription}
                />
              ) : (
                <Grid cols={3} gap="medium">
                  {events.map((event) => (
                    <Card key={event.slug} className="flex flex-col">
                      <CardHeader>
                        <div className="flex items-center justify-between gap-2">
                          <Badge variant="info">{copy.events.statuses[event.status]}</Badge>
                          <span className="type-caption text-muted-foreground">
                            {formatDate(event.dateIso, locale)}
                          </span>
                        </div>
                        <CardTitle className="mt-2">{event.title[locale]}</CardTitle>
                        <CardDescription>{event.location[locale]}</CardDescription>
                      </CardHeader>
                      <CardContent className="flex-1">
                        <p className="type-body-sm text-muted-foreground">
                          {event.summary[locale]}
                        </p>
                      </CardContent>
                      <CardFooter className="justify-start">
                        <Button asChild variant="link" size="sm">
                          <Link href={`/${locale}/events/${event.slug}`}>
                            {copy.home.events.cardCta}
                          </Link>
                        </Button>
                      </CardFooter>
                    </Card>
                  ))}
                </Grid>
              )}
            </div>
          </section>

          {/* 7. Competitions Preview */}
          <section>
            <SectionHeader
              title={copy.home.competitions.title}
              description={copy.home.competitions.description}
              actions={
                <Button asChild variant="outline" size="sm">
                  <Link href={`/${locale}/competitions`}>{copy.home.competitions.sectionCta}</Link>
                </Button>
              }
            />
            <div className="mt-6">
              {competitions.length === 0 ? (
                <EmptyState
                  icon={<Trophy className="h-5 w-5" />}
                  title={copy.home.competitions.emptyTitle}
                  description={copy.home.competitions.emptyDescription}
                />
              ) : (
                <Grid cols={3} gap="medium">
                  {competitions.map((comp) => (
                    <Card key={comp.slug} className="flex flex-col">
                      <CardHeader>
                        <div className="flex items-center justify-between gap-2">
                          <Badge variant="neutral">{comp.category[locale]}</Badge>
                          <span className="type-mono text-muted-foreground text-xs">
                            {comp.season}
                          </span>
                        </div>
                        <CardTitle className="mt-2">{comp.name[locale]}</CardTitle>
                      </CardHeader>
                      <CardContent className="flex-1">
                        <p className="type-body-sm text-muted-foreground">{comp.summary[locale]}</p>
                      </CardContent>
                      <CardFooter className="justify-start">
                        <Button asChild variant="link" size="sm">
                          <Link href={`/${locale}/competitions/${comp.slug}`}>
                            {copy.home.competitions.cardCta}
                          </Link>
                        </Button>
                      </CardFooter>
                    </Card>
                  ))}
                </Grid>
              )}
            </div>
          </section>

          {/* 8, 9, 10. Achievements, Leadership & Partners Previews */}
          <Grid cols={3} gap="medium">
            <Card className="flex flex-col">
              <CardHeader>
                <span className="bg-surface-secondary text-foreground mb-1 flex h-9 w-9 items-center justify-center rounded-md">
                  <Award className="h-4.5 w-4.5" aria-hidden="true" />
                </span>
                <CardTitle>{copy.home.achievements.title}</CardTitle>
                <CardDescription>{copy.home.achievements.description}</CardDescription>
              </CardHeader>
              <CardContent className="flex-1">
                {achievements.length === 0 ? (
                  <p className="type-body-sm text-muted-foreground">
                    {copy.home.achievements.emptyDescription}
                  </p>
                ) : (
                  <ul className="flex flex-col gap-2 text-sm">
                    {achievements.map((a) => (
                      <li key={a.id} className="text-foreground font-medium">
                        {a.title[locale]} ({a.year})
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
              <CardFooter className="justify-start">
                <Button asChild variant="outline" size="sm">
                  <Link href={`/${locale}/achievements`}>{copy.home.achievements.sectionCta}</Link>
                </Button>
              </CardFooter>
            </Card>

            <Card className="flex flex-col">
              <CardHeader>
                <span className="bg-surface-secondary text-foreground mb-1 flex h-9 w-9 items-center justify-center rounded-md">
                  <Users className="h-4.5 w-4.5" aria-hidden="true" />
                </span>
                <CardTitle>{copy.home.leadership.title}</CardTitle>
                <CardDescription>{copy.home.leadership.description}</CardDescription>
              </CardHeader>
              <CardContent className="flex-1">
                {leadership.length === 0 ? (
                  <p className="type-body-sm text-muted-foreground">
                    {copy.home.leadership.emptyDescription}
                  </p>
                ) : (
                  <ul className="flex flex-col gap-2 text-sm">
                    {leadership.map((l) => (
                      <li key={l.id} className="text-foreground">
                        <span className="font-medium">{l.displayName[locale]}</span>{" "}
                        <span className="text-muted-foreground">
                          — {copy.leadership.positions[l.position]}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
              <CardFooter className="justify-start">
                <Button asChild variant="outline" size="sm">
                  <Link href={`/${locale}/leadership`}>{copy.home.leadership.sectionCta}</Link>
                </Button>
              </CardFooter>
            </Card>

            <Card className="flex flex-col">
              <CardHeader>
                <span className="bg-surface-secondary text-foreground mb-1 flex h-9 w-9 items-center justify-center rounded-md">
                  <Handshake className="h-4.5 w-4.5" aria-hidden="true" />
                </span>
                <CardTitle>{copy.home.partners.title}</CardTitle>
                <CardDescription>{copy.home.partners.description}</CardDescription>
              </CardHeader>
              <CardContent className="flex-1">
                {partners.length === 0 ? (
                  <p className="type-body-sm text-muted-foreground">
                    {copy.home.partners.emptyDescription}
                  </p>
                ) : (
                  <ul className="flex flex-col gap-2 text-sm">
                    {partners.map((p) => (
                      <li key={p.id} className="text-foreground font-medium">
                        {p.name[locale]}
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
              <CardFooter className="justify-start">
                <Button asChild variant="outline" size="sm">
                  <Link href={`/${locale}/partners`}>{copy.home.partners.sectionCta}</Link>
                </Button>
              </CardFooter>
            </Card>
          </Grid>

          {/* 11. Final Join ROBO CTA */}
          <section className="border-border-subtle bg-surface-secondary rounded-xl border p-8 text-center sm:p-10">
            <div className="mx-auto flex max-w-2xl flex-col items-center gap-4">
              <h2 className="type-h1 text-foreground">{copy.home.finalCta.title}</h2>
              <p className="type-body-md text-muted-foreground">{copy.home.finalCta.description}</p>
              <Button
                asChild
                size="lg"
                variant="primary"
                trailingIcon={<ArrowRight className="h-4 w-4 rtl:rotate-180" />}
              >
                <Link href={`/${locale}/join`}>{copy.home.finalCta.cta}</Link>
              </Button>
            </div>
          </section>
        </Stack>
      </Container>
    </div>
  );
}

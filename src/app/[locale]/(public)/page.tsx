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
  Terminal,
  Trophy,
  Users,
  Wrench,
} from "lucide-react";
import { type Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Container, Grid } from "@/components/layouts";
import { CommitteeCard, RoboBoardSection, type RoboBoardLeaderItem } from "@/components/public";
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
import { getPublicApprovedLeadershipFromDb } from "@/modules/members-server";

const FOCUS_ICONS = {
  robotics: Bot,
  engineering: Wrench,
  software: Code2,
  hardware: CircuitBoard,
  embedded: Cpu,
  innovation: Lightbulb,
} as const;

const WHAT_WE_DO_ICONS = [Cpu, Wrench, Terminal, Trophy, Users, Lightbulb] as const;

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
  const dbLeadership = await getPublicApprovedLeadershipFromDb();
  const roboBoardLeaders: readonly RoboBoardLeaderItem[] =
    dbLeadership.length > 0
      ? dbLeadership.map((l) => ({
          id: l.id,
          profileKey: l.profileKey,
          position: l.position,
          displayName: l.displayName,
          ...(l.bio ? { bio: l.bio } : {}),
          ...(l.committeeSlug ? { committeeSlug: l.committeeSlug } : {}),
          ...(l.avatarUrl ? { avatarUrl: l.avatarUrl } : {}),
        }))
      : getPublicLeadership().map((l) => ({
          id: l.id,
          profileKey: l.id,
          position: l.position,
          displayName: l.displayName,
          ...(l.committeeSlug ? { committeeSlug: l.committeeSlug } : {}),
          ...(l.avatarUrl ? { avatarUrl: l.avatarUrl } : {}),
        }));
  const leadership = roboBoardLeaders.slice(0, 4);
  const committeeNames = Object.fromEntries(committees.map((c) => [c.slug, c.name[locale]]));
  const partners = getApprovedPartners().slice(0, 6);

  return (
    <div className="flex flex-col">
      {/* 1. Hero Section — Official Deep Navy + Circuit Grid + 3D Robotics Centerpiece */}
      <section className="border-brand-accent bg-brand-primary bg-robo-grid-dark text-text-inverse relative overflow-hidden border-b-2 py-14 sm:py-20 lg:py-24">
        <div
          aria-hidden="true"
          className="bg-robo-hero-glow pointer-events-none absolute inset-0"
        />
        <Container size="dashboard" className="relative">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-[minmax(0,1.08fr)_minmax(0,0.92fr)] lg:gap-12">
            {/* Hero Editorial Column */}
            <div className="flex flex-col items-start gap-5 text-start">
              <span className="border-brand-accent/40 bg-brand-secondary/90 text-brand-accent inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-semibold tracking-wide">
                <span aria-hidden="true" className="bg-brand-accent h-2 w-2 rounded-full" />
                {copy.home.hero.overline}
              </span>

              <h1 className="type-display-lg text-text-inverse max-w-2xl">
                {copy.home.hero.headline}
              </h1>

              <p className="type-body-lg text-text-inverse/85 max-w-xl">
                {copy.home.hero.description}
              </p>

              {/* Verified technical domain chips */}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                {copy.home.focus.items.slice(0, 4).map((domain) => (
                  <span
                    key={domain.id}
                    className="border-brand-accent/25 bg-brand-secondary/65 text-text-inverse/90 rounded-md border px-2.5 py-1 text-xs font-medium"
                  >
                    {domain.title}
                  </span>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-3">
                <Button
                  asChild
                  size="lg"
                  variant="primary"
                  trailingIcon={<ArrowRight className="h-4 w-4 rtl:rotate-180" />}
                >
                  <Link href={`/${locale}/about`}>{copy.home.hero.primaryCta}</Link>
                </Button>
                <Link
                  href={`/${locale}/committees`}
                  className="border-brand-accent/55 bg-brand-secondary/80 text-text-inverse hover:border-brand-accent hover:bg-brand-secondary inline-flex h-11 items-center justify-center rounded-md border px-5 text-base font-medium transition-colors"
                >
                  {copy.home.hero.secondaryCta}
                </Link>
              </div>
            </div>

            {/* Hero 3D Autonomous Robot Visual Frame */}
            <div className="relative mx-auto w-full max-w-xl lg:max-w-none">
              <div className="border-brand-accent/35 bg-brand-secondary/60 shadow-elevated relative overflow-hidden rounded-2xl border p-2 sm:p-3">
                <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl bg-[#09264A]">
                  <Image
                    src="/images/visuals/robo-hero-robot.jpg"
                    alt={copy.home.hero.visualAlt}
                    fill
                    priority
                    sizes="(max-width: 1024px) 100vw, 46vw"
                    className="object-cover object-center"
                  />
                  {/* Subtle bottom gradient for badge legibility */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#09264A]/90 via-[#09264A]/35 to-transparent"
                  />
                  <div className="absolute inset-x-3 bottom-3 flex items-center justify-between gap-2">
                    <span className="border-brand-accent/40 bg-brand-primary/85 text-brand-accent inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-semibold backdrop-blur-sm">
                      <Bot className="h-3.5 w-3.5" aria-hidden="true" />
                      {copy.home.hero.visualBadge}
                    </span>
                    <span className="border-brand-accent/30 bg-brand-primary/85 type-mono text-text-inverse hidden rounded-lg border px-2.5 py-1.5 text-xs backdrop-blur-sm sm:inline-flex">
                      {copy.brand.tagline}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </Container>
      </section>

      {/* 2. About ROBO Preview — Split Visual + Editorial Composition on White */}
      <section className="bg-background py-16 sm:py-20">
        <Container size="dashboard">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)] lg:gap-12">
            {/* Engineering Workbench Visual */}
            <div className="relative">
              <div className="border-border bg-brand-primary shadow-elevated relative overflow-hidden rounded-2xl border">
                <div className="relative aspect-video w-full overflow-hidden">
                  <Image
                    src="/images/visuals/robo-engineering-lab.jpg"
                    alt={copy.home.intro.visualAlt}
                    fill
                    sizes="(max-width: 1024px) 100vw, 45vw"
                    className="object-cover object-center"
                  />
                </div>
                <div className="bg-brand-primary text-text-inverse flex items-center justify-between gap-4 px-5 py-3.5">
                  <span className="type-caption text-brand-accent font-semibold">
                    {copy.brand.platform}
                  </span>
                  <span className="type-caption text-text-inverse/80">{copy.brand.tagline}</span>
                </div>
              </div>
            </div>

            {/* About ROBO Narrative + Focus Chips */}
            <div className="flex flex-col items-start gap-4 text-start">
              <div className="flex items-center gap-2">
                <span aria-hidden="true" className="bg-brand-accent h-1.5 w-6 rounded-full" />
                <p className="type-overline text-accent-text">{copy.home.intro.overline}</p>
              </div>
              <h2 className="type-h1 text-brand-primary">{copy.home.intro.title}</h2>
              <p className="type-body-lg text-muted-foreground">{copy.home.intro.body}</p>

              <div className="mt-2 grid w-full grid-cols-2 gap-2.5 sm:grid-cols-3">
                {copy.home.focus.items.map((item) => {
                  const IconComp = FOCUS_ICONS[item.id as keyof typeof FOCUS_ICONS] ?? Cpu;
                  return (
                    <div
                      key={item.id}
                      className="border-border bg-surface-secondary flex items-center gap-2.5 rounded-lg border px-3 py-2.5"
                    >
                      <span className="bg-surface-accent text-brand-primary flex h-7 w-7 shrink-0 items-center justify-center rounded-md">
                        <IconComp className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <span className="text-brand-primary text-xs font-semibold sm:text-sm">
                        {item.title}
                      </span>
                    </div>
                  );
                })}
              </div>

              <div className="pt-3">
                <Button
                  asChild
                  variant="secondary"
                  size="md"
                  trailingIcon={<ArrowRight className="h-4 w-4 rtl:rotate-180" />}
                >
                  <Link href={`/${locale}/about`}>{copy.home.intro.cta}</Link>
                </Button>
              </div>
            </div>
          </div>
        </Container>
      </section>

      {/* 3. ROBO at a Glance — Verified Structural Pillars on Deep Navy */}
      <section className="border-brand-accent/35 bg-brand-primary bg-robo-grid-dark text-text-inverse border-y py-14 sm:py-16">
        <Container size="dashboard">
          <div className="flex flex-col gap-2 text-start">
            <div className="flex items-center gap-2">
              <span aria-hidden="true" className="bg-brand-accent h-1.5 w-6 rounded-full" />
              <p className="type-overline text-brand-accent">{copy.home.atAGlance.overline}</p>
            </div>
            <h2 className="type-h2 text-text-inverse">{copy.home.atAGlance.title}</h2>
            <p className="type-body-md text-text-inverse/80 max-w-2xl">
              {copy.home.atAGlance.description}
            </p>
          </div>

          <Grid cols={4} gap="medium" className="mt-8">
            {copy.home.atAGlance.items.map((stat) => (
              <div
                key={stat.label}
                className="border-brand-accent/30 bg-brand-secondary/85 flex flex-col gap-2 rounded-xl border p-5"
              >
                <p className="type-display-sm type-mono text-brand-accent">{stat.value}</p>
                <h3 className="type-h4 text-text-inverse">{stat.label}</h3>
                <p className="type-body-sm text-text-inverse/75">{stat.detail}</p>
              </div>
            ))}
          </Grid>
        </Container>
      </section>

      {/* 4. Our Seven Committees — Light Surface (#F3F7FA) */}
      <section className="border-border bg-surface-secondary border-b py-16 sm:py-20">
        <Container size="dashboard">
          <SectionHeader
            title={copy.home.committees.title}
            description={copy.home.committees.description}
            actions={
              <Button asChild variant="secondary" size="sm">
                <Link href={`/${locale}/committees`}>{copy.home.committees.sectionCta}</Link>
              </Button>
            }
          />
          <Grid cols={3} gap="medium" className="mt-8">
            {committees.map((committee) => (
              <CommitteeCard
                key={committee.slug}
                committee={committee}
                locale={locale}
                ctaLabel={copy.home.committees.cardCta}
              />
            ))}
          </Grid>
        </Container>
      </section>

      {/* 5. What We Do — Distinct Engineering Activity Cards on White */}
      <section className="bg-background py-16 sm:py-20">
        <Container size="dashboard">
          <SectionHeader
            title={copy.home.whatWeDo.title}
            description={copy.home.whatWeDo.description}
            actions={
              <Button asChild variant="outline" size="sm">
                <Link href={`/${locale}/activities`}>{copy.home.whatWeDo.cta}</Link>
              </Button>
            }
          />
          <Grid cols={3} gap="medium" className="mt-8">
            {copy.home.whatWeDo.items.map((item, index) => {
              const IconComp = WHAT_WE_DO_ICONS[index % WHAT_WE_DO_ICONS.length] ?? Cpu;
              return (
                <Card
                  key={item.title}
                  className="bg-surface-secondary/70 hover:border-brand-accent/50 transition-colors"
                >
                  <CardHeader>
                    <div className="flex items-center justify-between gap-2">
                      <span className="border-brand-accent/35 bg-surface-accent text-brand-primary flex h-10 w-10 items-center justify-center rounded-lg border">
                        <IconComp className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <span className="type-mono text-accent-text text-xs font-semibold">
                        {String(index + 1).padStart(2, "0")}
                      </span>
                    </div>
                    <CardTitle className="mt-3">{item.title}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="type-body-sm text-muted-foreground">{item.description}</p>
                  </CardContent>
                </Card>
              );
            })}
          </Grid>
        </Container>
      </section>

      {/* 6 & 7. Events & Competitions Previews — Light Surface (#F3F7FA) */}
      <section className="border-border bg-surface-secondary border-y py-16 sm:py-20">
        <Container size="dashboard" className="flex flex-col gap-14">
          {/* Events Preview */}
          <div>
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
                          <Badge variant="accent">{copy.events.statuses[event.status]}</Badge>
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
          </div>

          {/* Competitions Preview */}
          <div>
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
                          <Badge variant="accent">{comp.category[locale]}</Badge>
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
          </div>
        </Container>
      </section>

      {/* 7.5 Robo Board — Dynamic Leadership Cards */}
      <section className="border-border bg-surface-secondary border-t py-16 sm:py-20">
        <Container size="dashboard">
          <SectionHeader
            title={locale === "ar" ? "مجلس إدارة روبو" : "Robo Board"}
            description={
              locale === "ar"
                ? "تعرّف على رئيس المجلس ونائبه ورؤساء اللجان ونوابهم. انقر على أي بطاقة لعرض التفاصيل."
                : "Meet our Board Head, Board Vice Head, Committee Heads, and Committee Vice Heads. Click any card to view full details."
            }
            actions={
              <Button asChild variant="outline" size="sm">
                <Link href={`/${locale}/leadership`}>{copy.home.leadership.sectionCta}</Link>
              </Button>
            }
          />
          <div className="mt-8">
            <RoboBoardSection
              leaders={roboBoardLeaders}
              locale={locale}
              positionLabels={copy.leadership.positions}
              committeeNames={committeeNames}
              emptyText={copy.home.leadership.emptyDescription}
              grouped
            />
          </div>
        </Container>
      </section>

      {/* 8, 9, 10. Achievements, Leadership & Partners + Final Join CTA on White */}
      <section className="bg-background py-16 sm:py-20">
        <Container size="dashboard" className="flex flex-col gap-14">
          <Grid cols={3} gap="medium">
            {/* Achievements Preview */}
            <Card className="flex flex-col">
              <CardHeader>
                <span className="border-brand-accent/35 bg-surface-accent text-brand-primary mb-1 flex h-11 w-11 items-center justify-center rounded-lg border">
                  <Award className="h-5 w-5" aria-hidden="true" />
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
                      <li key={a.id} className="text-brand-primary font-medium">
                        {a.title[locale]} ({a.year})
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
              <CardFooter className="border-border/60 mt-2 justify-start border-t pt-4">
                <Button asChild variant="outline" size="sm">
                  <Link href={`/${locale}/achievements`}>{copy.home.achievements.sectionCta}</Link>
                </Button>
              </CardFooter>
            </Card>

            {/* Leadership Preview */}
            <Card className="flex flex-col">
              <CardHeader>
                <span className="border-brand-accent/35 bg-surface-accent text-brand-primary mb-1 flex h-11 w-11 items-center justify-center rounded-lg border">
                  <Users className="h-5 w-5" aria-hidden="true" />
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
                      <li key={l.id} className="text-brand-primary">
                        <span className="font-medium">{l.displayName[locale]}</span>{" "}
                        <span className="text-muted-foreground">
                          — {copy.leadership.positions[l.position]}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
              <CardFooter className="border-border/60 mt-2 justify-start border-t pt-4">
                <Button asChild variant="outline" size="sm">
                  <Link href={`/${locale}/leadership`}>{copy.home.leadership.sectionCta}</Link>
                </Button>
              </CardFooter>
            </Card>

            {/* Partners Preview */}
            <Card className="flex flex-col">
              <CardHeader>
                <span className="border-brand-accent/35 bg-surface-accent text-brand-primary mb-1 flex h-11 w-11 items-center justify-center rounded-lg border">
                  <Handshake className="h-5 w-5" aria-hidden="true" />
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
                      <li key={p.id} className="text-brand-primary font-medium">
                        {p.name[locale]}
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
              <CardFooter className="border-border/60 mt-2 justify-start border-t pt-4">
                <Button asChild variant="outline" size="sm">
                  <Link href={`/${locale}/partners`}>{copy.home.partners.sectionCta}</Link>
                </Button>
              </CardFooter>
            </Card>
          </Grid>

          {/* 11. Final Join ROBO CTA Banner — Deep Navy + Circuit Grid + Cyan Glow */}
          <div className="border-brand-accent/40 bg-brand-primary bg-robo-grid-dark text-text-inverse shadow-elevated relative overflow-hidden rounded-2xl border p-8 text-center sm:p-14">
            <div
              aria-hidden="true"
              className="bg-robo-hero-glow pointer-events-none absolute inset-0"
            />
            <div className="relative mx-auto flex max-w-2xl flex-col items-center gap-4">
              <span className="border-brand-accent/40 bg-brand-secondary/80 text-brand-accent inline-flex items-center gap-2 rounded-full border px-3.5 py-1 text-xs font-semibold tracking-wide">
                <span aria-hidden="true" className="bg-brand-accent h-1.5 w-1.5 rounded-full" />
                {copy.home.finalCta.overline}
              </span>
              <h2 className="type-display-sm text-text-inverse">{copy.home.finalCta.title}</h2>
              <p className="type-body-lg text-text-inverse/80">{copy.home.finalCta.description}</p>
              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <Button
                  asChild
                  size="lg"
                  variant="primary"
                  trailingIcon={<ArrowRight className="h-4 w-4 rtl:rotate-180" />}
                >
                  <Link href={`/${locale}/join`}>{copy.home.finalCta.cta}</Link>
                </Button>
                <Link
                  href={`/${locale}/contact`}
                  className="border-brand-accent/50 bg-brand-secondary/80 text-text-inverse hover:border-brand-accent hover:bg-brand-secondary inline-flex h-11 items-center justify-center rounded-md border px-5 text-base font-medium transition-colors"
                >
                  {copy.home.finalCta.secondaryCta}
                </Link>
              </div>
            </div>
          </div>
        </Container>
      </section>
    </div>
  );
}

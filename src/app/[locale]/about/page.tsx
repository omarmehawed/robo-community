import {
  ArrowRight,
  Bot,
  CheckCircle2,
  Compass,
  Cpu,
  Lightbulb,
  Target,
  Wrench,
} from "lucide-react";
import { type Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Container, Grid } from "@/components/layouts";
import { PublicPageHero } from "@/components/public";
import { SectionHeader } from "@/components/shared";
import { Badge, Button, Card, CardContent, CardHeader, CardTitle } from "@/components/ui";
import { getPublicCopy } from "@/content/public";
import { isSupportedLocale } from "@/i18n";
import { buildPublicMetadata } from "@/lib/seo/metadata";

const FOCUS_ICONS = [Bot, Wrench, Cpu, Target, Lightbulb] as const;

interface AboutPageProps {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: AboutPageProps): Promise<Metadata> {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) return {};
  const copy = getPublicCopy(locale);

  return buildPublicMetadata({
    locale,
    path: "/about",
    title: copy.nav.about,
    description: copy.about.description,
  });
}

export default async function AboutPage({ params }: AboutPageProps) {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) {
    notFound();
  }

  const copy = getPublicCopy(locale);

  return (
    <div className="flex flex-col">
      {/* 1. Dark Engineering Hero */}
      <PublicPageHero
        overline={copy.about.overline}
        title={copy.about.title}
        description={copy.about.description}
        actions={
          <>
            <Button
              asChild
              variant="primary"
              trailingIcon={<ArrowRight className="h-4 w-4 rtl:rotate-180" />}
            >
              <Link href={`/${locale}/committees`}>{copy.about.ctaCommittees}</Link>
            </Button>
            <Link
              href={`/${locale}/join`}
              className="border-brand-accent/50 bg-brand-secondary/80 text-text-inverse hover:border-brand-accent hover:bg-brand-secondary inline-flex h-10 items-center justify-center rounded-md border px-4 text-sm font-medium transition-colors"
            >
              {copy.about.ctaJoin}
            </Link>
          </>
        }
        aside={
          <div className="border-brand-accent/35 bg-brand-secondary/80 rounded-2xl border p-5">
            <div className="flex items-center justify-between gap-2 pb-3">
              <span className="type-overline text-brand-accent">{copy.about.logoCardTitle}</span>
              <Badge variant="neutral">{copy.brand.draftBadge}</Badge>
            </div>
            <div className="flex items-center justify-center rounded-xl bg-white p-6">
              <Image
                src="/images/brand/robo-logo.jpg"
                alt="ROBO supplied brand logo"
                width={260}
                height={110}
                className="h-auto w-56 object-contain"
              />
            </div>
            <p className="type-caption text-text-inverse/75 mt-3">{copy.about.logoCardCaption}</p>
          </div>
        }
      />

      {/* 2. Who We Are + Engineering Workbench Visual */}
      <section className="bg-background py-14 sm:py-18">
        <Container size="dashboard">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)]">
            <div className="flex flex-col gap-4 text-start">
              <div className="flex items-center gap-2">
                <span aria-hidden="true" className="bg-brand-accent h-1.5 w-6 rounded-full" />
                <p className="type-overline text-accent-text">{copy.about.overline}</p>
              </div>
              <h2 className="type-h1 text-brand-primary">{copy.about.whoWeAreTitle}</h2>
              <p className="type-body-lg text-muted-foreground">{copy.about.whoWeAreBody}</p>
            </div>

            <div className="border-border bg-brand-primary shadow-elevated overflow-hidden rounded-2xl border">
              <div className="relative aspect-video w-full overflow-hidden">
                <Image
                  src="/images/visuals/robo-engineering-lab.jpg"
                  alt={copy.home.intro.visualAlt}
                  fill
                  sizes="(max-width: 1024px) 100vw, 45vw"
                  className="object-cover object-center"
                />
              </div>
            </div>
          </div>
        </Container>
      </section>

      {/* 3. Mission & Vision — Light Surface (#F3F7FA) */}
      <section className="border-border bg-surface-secondary border-y py-14 sm:py-16">
        <Container size="dashboard">
          <Grid cols={2} gap="medium">
            <Card className="border-brand-accent/35 relative overflow-hidden">
              <div aria-hidden="true" className="bg-brand-accent h-1 w-full" />
              <CardHeader>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="bg-surface-accent text-brand-primary flex h-9 w-9 items-center justify-center rounded-lg">
                      <Target className="h-4.5 w-4.5" aria-hidden="true" />
                    </span>
                    <CardTitle>{copy.about.missionTitle}</CardTitle>
                  </div>
                  <Badge variant="neutral">{copy.brand.draftBadge}</Badge>
                </div>
              </CardHeader>
              <CardContent>
                <p className="type-body-md text-muted-foreground">{copy.about.missionBody}</p>
              </CardContent>
            </Card>

            <Card className="border-brand-primary/25 relative overflow-hidden">
              <div aria-hidden="true" className="bg-brand-primary h-1 w-full" />
              <CardHeader>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="bg-surface-accent text-brand-primary flex h-9 w-9 items-center justify-center rounded-lg">
                      <Compass className="h-4.5 w-4.5" aria-hidden="true" />
                    </span>
                    <CardTitle>{copy.about.visionTitle}</CardTitle>
                  </div>
                  <Badge variant="neutral">{copy.brand.draftBadge}</Badge>
                </div>
              </CardHeader>
              <CardContent>
                <p className="type-body-md text-muted-foreground">{copy.about.visionBody}</p>
              </CardContent>
            </Card>
          </Grid>
        </Container>
      </section>

      {/* 4. Our Technical Focus — White */}
      <section className="bg-background py-14 sm:py-16">
        <Container size="dashboard">
          <SectionHeader title={copy.about.focusTitle} />
          <Grid cols={3} gap="medium" className="mt-6">
            {copy.about.focusItems.map((item, idx) => {
              const IconComp = FOCUS_ICONS[idx % FOCUS_ICONS.length] ?? Cpu;
              return (
                <Card key={item.title} className="bg-surface-secondary/60">
                  <CardHeader>
                    <span className="border-brand-accent/35 bg-surface-accent text-brand-primary mb-1 flex h-10 w-10 items-center justify-center rounded-lg border">
                      <IconComp className="h-5 w-5" aria-hidden="true" />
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
        </Container>
      </section>

      {/* 5. How We Work — Deep Navy Engineering Process Band */}
      <section className="border-brand-accent/30 bg-brand-primary bg-robo-grid-dark text-text-inverse border-y py-14 sm:py-16">
        <Container size="dashboard">
          <h2 className="type-h2 text-text-inverse">{copy.about.howWeWorkTitle}</h2>
          <Grid cols={3} gap="medium" className="mt-6">
            {copy.about.howWeWorkSteps.map((step, idx) => (
              <div
                key={step.title}
                className="border-brand-accent/30 bg-brand-secondary/85 flex flex-col gap-2 rounded-xl border p-5"
              >
                <span className="type-mono text-brand-accent text-sm font-semibold">
                  0{idx + 1}
                </span>
                <h3 className="type-h4 text-text-inverse">{step.title}</h3>
                <p className="type-body-sm text-text-inverse/80">{step.description}</p>
              </div>
            ))}
          </Grid>
        </Container>
      </section>

      {/* 6. What Makes ROBO Different — Cyan Tint Accent Band */}
      <section className="bg-background py-14 sm:py-16">
        <Container size="dashboard">
          <SectionHeader
            title={copy.about.differentTitle}
            description={copy.about.differentDescription}
          />
          <Grid cols={2} gap="medium" className="mt-6">
            {copy.about.differentItems.map((item) => (
              <Card key={item.title} className="border-brand-accent/30 bg-surface-accent/55">
                <CardHeader>
                  <div className="flex items-center gap-2.5">
                    <CheckCircle2
                      className="text-accent-text h-5 w-5 shrink-0"
                      aria-hidden="true"
                    />
                    <CardTitle>{item.title}</CardTitle>
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="type-body-sm text-brand-secondary">{item.description}</p>
                </CardContent>
              </Card>
            ))}
          </Grid>
        </Container>
      </section>

      {/* 7. Community Values — Light Surface (#F3F7FA) */}
      <section className="border-border bg-surface-secondary border-t py-14 sm:py-16">
        <Container size="dashboard" className="flex flex-col gap-12">
          <div>
            <SectionHeader
              title={copy.about.valuesTitle}
              actions={<Badge variant="neutral">{copy.brand.draftBadge}</Badge>}
            />
            <Grid cols={3} gap="medium" className="mt-6">
              {copy.about.values.map((val) => (
                <Card key={val.title}>
                  <CardHeader>
                    <CardTitle>{val.title}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="type-body-sm text-muted-foreground">{val.description}</p>
                  </CardContent>
                </Card>
              ))}
            </Grid>
          </div>

          {/* 8. Bottom CTA Banner */}
          <div className="border-brand-accent/35 bg-brand-primary bg-robo-grid-dark text-text-inverse flex flex-col items-start justify-between gap-6 rounded-2xl border p-8 sm:flex-row sm:items-center sm:p-10">
            <div className="flex flex-col gap-2 text-start">
              <h2 className="type-h2 text-text-inverse">{copy.home.finalCta.title}</h2>
              <p className="type-body-md text-text-inverse/80 max-w-xl">
                {copy.home.finalCta.description}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <Button
                asChild
                variant="primary"
                trailingIcon={<ArrowRight className="h-4 w-4 rtl:rotate-180" />}
              >
                <Link href={`/${locale}/join`}>{copy.about.ctaJoin}</Link>
              </Button>
              <Link
                href={`/${locale}/activities`}
                className="border-brand-accent/50 bg-brand-secondary/80 text-text-inverse hover:border-brand-accent hover:bg-brand-secondary inline-flex h-10 items-center justify-center rounded-md border px-4 text-sm font-medium transition-colors"
              >
                {copy.about.ctaActivities}
              </Link>
            </div>
          </div>
        </Container>
      </section>
    </div>
  );
}

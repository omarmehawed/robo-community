import { type Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Container, Grid, Stack } from "@/components/layouts";
import { PageHeader, SectionHeader } from "@/components/shared";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Separator,
} from "@/components/ui";
import { getPublicCopy } from "@/content/public";
import { isSupportedLocale } from "@/i18n";
import { buildPublicMetadata } from "@/lib/seo/metadata";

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
    <Container size="dashboard" className="py-10">
      <Stack gap="section">
        <PageHeader
          overline={copy.about.overline}
          title={copy.about.title}
          description={copy.about.description}
        />

        {/* Who We Are + Supplied ROBO Logo Asset framed on clean white card (per Q3) */}
        <section className="grid grid-cols-1 items-center gap-8 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,0.65fr)]">
          <div className="flex flex-col gap-3 text-start">
            <h2 className="type-h2 text-foreground">{copy.about.whoWeAreTitle}</h2>
            <p className="type-body-lg text-foreground-secondary">{copy.about.whoWeAreBody}</p>
          </div>

          <Card className="overflow-hidden">
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <CardTitle>{copy.about.logoCardTitle}</CardTitle>
                <Badge variant="warning">{copy.brand.draftBadge}</Badge>
              </div>
              <CardDescription>{copy.about.logoCardCaption}</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="border-border-subtle flex items-center justify-center rounded-lg border bg-white p-6">
                <Image
                  src="/images/brand/robo-logo.jpg"
                  alt="ROBO supplied brand logo"
                  width={260}
                  height={110}
                  className="h-auto w-56 object-contain"
                  priority={false}
                />
              </div>
            </CardContent>
          </Card>
        </section>

        {/* Mission & Vision (explicitly labeled Draft Pending Owner Review) */}
        <Grid cols={2} gap="medium">
          <Card>
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <CardTitle>{copy.about.missionTitle}</CardTitle>
                <Badge variant="neutral">{copy.brand.draftBadge}</Badge>
              </div>
            </CardHeader>
            <CardContent>
              <p className="type-body-md text-foreground-secondary">{copy.about.missionBody}</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <CardTitle>{copy.about.visionTitle}</CardTitle>
                <Badge variant="neutral">{copy.brand.draftBadge}</Badge>
              </div>
            </CardHeader>
            <CardContent>
              <p className="type-body-md text-foreground-secondary">{copy.about.visionBody}</p>
            </CardContent>
          </Card>
        </Grid>

        <Separator />

        {/* Our Focus */}
        <section>
          <SectionHeader title={copy.about.focusTitle} />
          <Grid cols={3} gap="medium" className="mt-5">
            {copy.about.focusItems.map((item) => (
              <Card key={item.title}>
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

        {/* How We Work */}
        <section>
          <SectionHeader title={copy.about.howWeWorkTitle} />
          <Grid cols={3} gap="medium" className="mt-5">
            {copy.about.howWeWorkSteps.map((step, idx) => (
              <Card key={step.title} variant="flat" className="bg-surface-secondary/50">
                <CardHeader>
                  <span className="type-mono text-muted-foreground text-xs">0{idx + 1}</span>
                  <CardTitle>{step.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="type-body-sm text-muted-foreground">{step.description}</p>
                </CardContent>
              </Card>
            ))}
          </Grid>
        </section>

        {/* Proposed Values */}
        <section>
          <SectionHeader
            title={copy.about.valuesTitle}
            actions={<Badge variant="neutral">{copy.brand.draftBadge}</Badge>}
          />
          <Grid cols={3} gap="medium" className="mt-5">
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
        </section>

        {/* About CTA */}
        <div className="flex flex-wrap items-center gap-3 pt-2">
          <Button asChild variant="primary">
            <Link href={`/${locale}/committees`}>{copy.about.ctaCommittees}</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href={`/${locale}/activities`}>{copy.about.ctaActivities}</Link>
          </Button>
        </div>
      </Stack>
    </Container>
  );
}

import { ArrowLeft, ArrowRight, Award, Building2, ChevronRight, Users } from "lucide-react";
import { type Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Container } from "@/components/layouts";
import { Badge, Button, Card, CardContent, CardHeader, CardTitle } from "@/components/ui";
import { getCommitteeBySlug, getPublicCopy } from "@/content/public";
import { isSupportedLocale } from "@/i18n";
import { buildPublicMetadata } from "@/lib/seo/metadata";
import { getPublicLeaderProfile } from "@/modules/members-server";

export const dynamic = "force-dynamic";

interface LeaderProfilePageProps {
  params: Promise<{ locale: string; leader: string }>;
}

function getInitials(name: string): string {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0] ?? "")
      .join("")
      .toUpperCase() || "RB"
  );
}

export async function generateMetadata({ params }: LeaderProfilePageProps): Promise<Metadata> {
  const { locale, leader: leaderParam } = await params;
  if (!isSupportedLocale(locale)) return {};

  const leader = await getPublicLeaderProfile(leaderParam);
  if (!leader) return {};

  const copy = getPublicCopy(locale);
  const name = leader.displayName[locale];
  const positionLabel = copy.leadership.positions[leader.position];
  const description = leader.bio
    ? leader.bio.slice(0, 155)
    : locale === "ar"
      ? `${name} — ${positionLabel} في مجتمع ROBO.`
      : `${name} — ${positionLabel} at ROBO Community.`;

  return buildPublicMetadata({
    locale,
    path: `/leadership/${encodeURIComponent(leader.profileKey)}`,
    title: name,
    description,
  });
}

export default async function LeaderProfilePage({ params }: LeaderProfilePageProps) {
  const { locale, leader: leaderParam } = await params;
  if (!isSupportedLocale(locale)) {
    notFound();
  }

  const leader = await getPublicLeaderProfile(leaderParam);
  if (!leader) {
    notFound();
  }

  const isAr = locale === "ar";
  const copy = getPublicCopy(locale);
  const name = leader.displayName[locale];
  const positionLabel = copy.leadership.positions[leader.position];
  const committee = leader.committeeSlug ? getCommitteeBySlug(leader.committeeSlug) : undefined;
  const isBoard = leader.position === "board_head" || leader.position === "board_vice_head";
  const initials = getInitials(name);

  return (
    <div className="flex flex-col">
      {/* Leader Hero */}
      <section className="border-brand-accent bg-brand-primary bg-robo-grid-dark text-text-inverse relative overflow-hidden border-b-2 py-12 sm:py-16">
        <div
          aria-hidden="true"
          className="bg-robo-hero-glow pointer-events-none absolute inset-0 opacity-75"
        />
        <Container size="dashboard" className="relative">
          {/* Breadcrumbs */}
          <nav
            aria-label={isAr ? "مسار التنقل" : "Breadcrumb"}
            className="text-text-inverse/75 mb-8 flex flex-wrap items-center gap-1.5 text-xs font-medium"
          >
            <Link href={`/${locale}`} className="hover:text-brand-accent transition-colors">
              {copy.nav.home}
            </Link>
            <ChevronRight className="h-3.5 w-3.5 rtl:rotate-180" aria-hidden="true" />
            <Link
              href={`/${locale}/leadership`}
              className="hover:text-brand-accent transition-colors"
            >
              {copy.nav.leadership}
            </Link>
            <ChevronRight className="h-3.5 w-3.5 rtl:rotate-180" aria-hidden="true" />
            <span className="text-text-inverse font-semibold">{name}</span>
          </nav>

          {/* Identity Header */}
          <div className="flex flex-col items-start gap-7 sm:flex-row sm:items-center">
            <div className="border-brand-accent/50 bg-brand-secondary relative h-32 w-32 shrink-0 overflow-hidden rounded-2xl border-2 shadow-xl sm:h-40 sm:w-40">
              {leader.avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={leader.avatarUrl} alt={name} className="h-full w-full object-cover" />
              ) : (
                <div className="bg-surface-accent/15 text-brand-accent flex h-full w-full items-center justify-center text-4xl font-bold tracking-wider">
                  {initials}
                </div>
              )}
            </div>

            <div className="flex min-w-0 flex-1 flex-col items-start gap-3 text-start">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant={isBoard ? "primary" : "accent"} className="text-xs">
                  {positionLabel}
                </Badge>
                {committee ? (
                  <Link href={`/${locale}/committees/${committee.slug}`}>
                    <Badge
                      variant="neutral"
                      className="hover:border-brand-accent/60 cursor-pointer transition-colors"
                    >
                      {committee.name[locale]}
                    </Badge>
                  </Link>
                ) : null}
              </div>

              <h1 className="type-display-sm text-text-inverse">{name}</h1>

              <p className="type-body-md text-text-inverse/80 max-w-2xl">
                {committee
                  ? isAr
                    ? `${positionLabel} — لجنة ${committee.name[locale]} في مجتمع ROBO.`
                    : `${positionLabel} — ${committee.name[locale]} Committee at ROBO Community.`
                  : isAr
                    ? `${positionLabel} في مجلس إدارة مجتمع ROBO.`
                    : `${positionLabel} on the ROBO Executive Board.`}
              </p>
            </div>
          </div>
        </Container>
      </section>

      {/* Main Content */}
      <section className="bg-surface-secondary py-12 sm:py-16">
        <Container size="dashboard">
          <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
            {/* Full Bio Card */}
            <Card className="border-border shadow-sm">
              <CardHeader className="border-border/60 border-b pb-4">
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Award className="text-brand-accent h-5 w-5" aria-hidden="true" />
                  {isAr ? "النبذة التعريفية والخبرة" : "Bio & Background"}
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-6">
                {leader.bio ? (
                  <p className="text-brand-secondary text-base leading-relaxed whitespace-pre-line">
                    {leader.bio}
                  </p>
                ) : (
                  <p className="text-text-secondary text-sm leading-relaxed">
                    {isAr
                      ? "لم يقم هذا القائد بإضافة نبذة تعريفية في ملفه الشخصي بعد."
                      : "This leader has not added a personal bio to their profile yet."}
                  </p>
                )}
              </CardContent>
            </Card>

            {/* Sidebar: Role & Navigation */}
            <div className="flex flex-col gap-5">
              <Card className="border-border shadow-sm">
                <CardHeader className="border-border/60 border-b pb-4">
                  <CardTitle className="flex items-center gap-2 text-base">
                    <Users className="text-brand-accent h-4.5 w-4.5" aria-hidden="true" />
                    {isAr ? "الدور القيادي" : "Leadership Role"}
                  </CardTitle>
                </CardHeader>
                <CardContent className="flex flex-col gap-4 pt-5 text-sm">
                  <div>
                    <p className="text-text-muted text-xs font-medium tracking-wide uppercase">
                      {isAr ? "المنصب" : "Position"}
                    </p>
                    <p className="text-brand-primary mt-1 font-semibold">{positionLabel}</p>
                  </div>

                  {committee ? (
                    <div className="border-border/60 border-t pt-4">
                      <p className="text-text-muted text-xs font-medium tracking-wide uppercase">
                        {isAr ? "اللجنة" : "Committee"}
                      </p>
                      <p className="text-brand-primary mt-1 font-semibold">
                        {committee.name[locale]}
                      </p>
                      <p className="text-text-secondary mt-1 text-xs leading-relaxed">
                        {committee.shortDescription[locale]}
                      </p>
                      <Button
                        asChild
                        variant="outline"
                        size="sm"
                        className="mt-3 w-full justify-between"
                      >
                        <Link href={`/${locale}/committees/${committee.slug}`}>
                          <span className="inline-flex items-center gap-1.5">
                            <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
                            {isAr ? "استكشف اللجنة" : "Explore Committee"}
                          </span>
                          <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" aria-hidden="true" />
                        </Link>
                      </Button>
                    </div>
                  ) : null}
                </CardContent>
              </Card>

              <Button asChild variant="secondary" size="md" className="w-full justify-center">
                <Link href={`/${locale}/leadership`}>
                  <ArrowLeft className="me-1.5 h-4 w-4 rtl:rotate-180" aria-hidden="true" />
                  {isAr ? "العودة إلى مجلس إدارة روبو" : "Back to Robo Board"}
                </Link>
              </Button>
            </div>
          </div>
        </Container>
      </section>
    </div>
  );
}

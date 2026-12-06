import { ArrowRight, Users } from "lucide-react";
import { type Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Container, Grid, Stack } from "@/components/layouts";
import { PublicPageHero } from "@/components/public";
import { EmptyState, SectionHeader } from "@/components/shared";
import { Avatar, Badge, Button, Card } from "@/components/ui";
import {
  getCommitteeBySlug,
  getPublicCopy,
  getPublicLeadership,
  type PublicLeaderRecord,
} from "@/content/public";
import { isSupportedLocale, type Locale } from "@/i18n";
import { buildPublicMetadata } from "@/lib/seo/metadata";
import { getPublicApprovedLeadershipFromDb } from "@/modules/members-server";

interface LeadershipPageProps {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: LeadershipPageProps): Promise<Metadata> {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) return {};
  const copy = getPublicCopy(locale);

  return buildPublicMetadata({
    locale,
    path: "/leadership",
    title: copy.leadership.title,
    description: copy.leadership.description,
  });
}

function LeaderCard({
  leader,
  locale,
  positionLabel,
}: {
  leader: PublicLeaderRecord;
  locale: Locale;
  positionLabel: string;
}) {
  const committee = leader.committeeSlug ? getCommitteeBySlug(leader.committeeSlug) : undefined;
  const initials = leader.displayName[locale]
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0] ?? "")
    .join("")
    .toUpperCase();

  return (
    <Card className="flex items-center gap-4 p-5">
      <Avatar
        size="lg"
        alt={leader.displayName[locale]}
        fallback={initials || "RB"}
        {...(leader.avatarUrl ? { src: leader.avatarUrl } : {})}
      />
      <div className="flex min-w-0 flex-col gap-1 text-start">
        <p className="text-brand-primary truncate font-semibold">{leader.displayName[locale]}</p>
        <p className="type-caption text-muted-foreground">{positionLabel}</p>
        {committee ? (
          <Badge variant="accent" className="mt-1 w-fit">
            {committee.name[locale]}
          </Badge>
        ) : null}
      </div>
    </Card>
  );
}

export default async function LeadershipPage({ params }: LeadershipPageProps) {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) {
    notFound();
  }

  const copy = getPublicCopy(locale);
  const dbLeaders = await getPublicApprovedLeadershipFromDb();
  const allLeaders: readonly PublicLeaderRecord[] =
    dbLeaders.length > 0
      ? dbLeaders.map((l) => ({
          id: l.id,
          position: l.position,
          displayName: l.displayName,
          approvedForPublic: true,
          ...(l.committeeSlug
            ? { committeeSlug: l.committeeSlug as NonNullable<PublicLeaderRecord["committeeSlug"]> }
            : {}),
          ...(l.avatarUrl ? { avatarUrl: l.avatarUrl } : {}),
        }))
      : getPublicLeadership();

  const board = allLeaders.filter(
    (l) => l.position === "board_head" || l.position === "board_vice_head",
  );
  const committeeHeads = allLeaders.filter((l) => l.position === "committee_head");
  const committeeViceHeads = allLeaders.filter((l) => l.position === "committee_vice_head");

  return (
    <div className="flex flex-col">
      <PublicPageHero
        overline={copy.leadership.overline}
        title={copy.leadership.title}
        description={copy.leadership.description}
        actions={
          <Button
            asChild
            variant="primary"
            trailingIcon={<ArrowRight className="h-4 w-4 rtl:rotate-180" />}
          >
            <Link href={`/${locale}/committees`}>{copy.leadership.ctaCommittees}</Link>
          </Button>
        }
      />

      <section className="bg-surface-secondary py-14 sm:py-16">
        <Container size="dashboard">
          {allLeaders.length === 0 ? (
            <EmptyState
              icon={<Users className="h-5 w-5" />}
              title={copy.leadership.emptyTitle}
              description={copy.leadership.emptyDescription}
              action={
                <Button asChild variant="outline" size="sm">
                  <Link href={`/${locale}/committees`}>{copy.leadership.ctaCommittees}</Link>
                </Button>
              }
            />
          ) : (
            <Stack gap="section">
              {board.length > 0 ? (
                <section>
                  <SectionHeader title={copy.leadership.boardSectionTitle} />
                  <Grid cols={2} gap="medium" className="mt-5">
                    {board.map((leader) => (
                      <LeaderCard
                        key={leader.id}
                        leader={leader}
                        locale={locale}
                        positionLabel={copy.leadership.positions[leader.position]}
                      />
                    ))}
                  </Grid>
                </section>
              ) : null}

              {committeeHeads.length > 0 ? (
                <section>
                  <SectionHeader title={copy.leadership.committeeHeadsTitle} />
                  <Grid cols={3} gap="medium" className="mt-5">
                    {committeeHeads.map((leader) => (
                      <LeaderCard
                        key={leader.id}
                        leader={leader}
                        locale={locale}
                        positionLabel={copy.leadership.positions[leader.position]}
                      />
                    ))}
                  </Grid>
                </section>
              ) : null}

              {committeeViceHeads.length > 0 ? (
                <section>
                  <SectionHeader title={copy.leadership.committeeViceHeadsTitle} />
                  <Grid cols={3} gap="medium" className="mt-5">
                    {committeeViceHeads.map((leader) => (
                      <LeaderCard
                        key={leader.id}
                        leader={leader}
                        locale={locale}
                        positionLabel={copy.leadership.positions[leader.position]}
                      />
                    ))}
                  </Grid>
                </section>
              ) : null}
            </Stack>
          )}
        </Container>
      </section>
    </div>
  );
}

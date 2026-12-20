import { ArrowRight, Users } from "lucide-react";
import { type Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Container, Stack } from "@/components/layouts";
import { PublicPageHero, RoboBoardSection, type RoboBoardLeaderItem } from "@/components/public";
import { EmptyState, SectionHeader } from "@/components/shared";
import { Button } from "@/components/ui";
import { getCommittees, getPublicCopy, getPublicLeadership } from "@/content/public";
import { isSupportedLocale } from "@/i18n";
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

export default async function LeadershipPage({ params }: LeadershipPageProps) {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) {
    notFound();
  }

  const copy = getPublicCopy(locale);
  const dbLeaders = await getPublicApprovedLeadershipFromDb();
  const allLeaders: readonly RoboBoardLeaderItem[] =
    dbLeaders.length > 0
      ? dbLeaders.map((l) => ({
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

  const committeeNames = Object.fromEntries(getCommittees().map((c) => [c.slug, c.name[locale]]));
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
                  <div className="mt-5">
                    <RoboBoardSection
                      leaders={board}
                      locale={locale}
                      positionLabels={copy.leadership.positions}
                      committeeNames={committeeNames}
                      columns={2}
                    />
                  </div>
                </section>
              ) : null}

              {committeeHeads.length > 0 ? (
                <section>
                  <SectionHeader title={copy.leadership.committeeHeadsTitle} />
                  <div className="mt-5">
                    <RoboBoardSection
                      leaders={committeeHeads}
                      locale={locale}
                      positionLabels={copy.leadership.positions}
                      committeeNames={committeeNames}
                    />
                  </div>
                </section>
              ) : null}

              {committeeViceHeads.length > 0 ? (
                <section>
                  <SectionHeader title={copy.leadership.committeeViceHeadsTitle} />
                  <div className="mt-5">
                    <RoboBoardSection
                      leaders={committeeViceHeads}
                      locale={locale}
                      positionLabels={copy.leadership.positions}
                      committeeNames={committeeNames}
                    />
                  </div>
                </section>
              ) : null}
            </Stack>
          )}
        </Container>
      </section>
    </div>
  );
}

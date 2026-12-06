import {
  CONTACT_CHANNELS,
  PUBLIC_ACHIEVEMENTS,
  PUBLIC_COMPETITIONS,
  PUBLIC_EVENTS,
  PUBLIC_LEADERSHIP,
  PUBLIC_PARTNERS,
  RECRUITMENT_CONFIG,
} from "./collections";
import { COMMITTEES } from "./committees";
import { TEST_FIXTURE_COMPETITIONS, TEST_FIXTURE_EVENTS } from "./fixtures.dev";
import {
  type CommitteeCategory,
  type CommitteeRecord,
  type ContactChannelsConfig,
  type PublicAchievementRecord,
  type PublicCompetitionRecord,
  type PublicCompetitionStatus,
  type PublicEventRecord,
  type PublicLeaderRecord,
  type PublicPartnerRecord,
  type RecruitmentPublicConfig,
} from "./types";

/**
 * Explicitly rejects test fixtures in production regardless of environment flags.
 */
export function isTestFixturesEnabled(
  env: Record<string, string | undefined> = process.env,
): boolean {
  if (env.NODE_ENV === "production") {
    return false;
  }
  return env.PUBLIC_TEST_FIXTURES === "1";
}

export function getCommittees(category?: CommitteeCategory): readonly CommitteeRecord[] {
  if (!category) return COMMITTEES;
  return COMMITTEES.filter((c) => c.category === category);
}

export function getCommitteeBySlug(slug: string): CommitteeRecord | undefined {
  return COMMITTEES.find((c) => c.slug === slug);
}

export type EventTimeFilter = "all" | "upcoming" | "past";

export function getPublishedEvents(
  filter: EventTimeFilter = "all",
  env: Record<string, string | undefined> = process.env,
): readonly PublicEventRecord[] {
  const source = isTestFixturesEnabled(env)
    ? [...PUBLIC_EVENTS, ...TEST_FIXTURE_EVENTS]
    : PUBLIC_EVENTS;

  const published = source.filter((event) => event.published);

  if (filter === "upcoming") {
    return published.filter((e) => e.status === "upcoming" || e.status === "ongoing");
  }
  if (filter === "past") {
    return published.filter((e) => e.status === "completed" || e.status === "cancelled");
  }
  return published;
}

export function getPublishedEventBySlug(
  slug: string,
  env: Record<string, string | undefined> = process.env,
): PublicEventRecord | undefined {
  return getPublishedEvents("all", env).find((event) => event.slug === slug);
}

export type CompetitionStatusFilter = "all" | "upcoming" | "ongoing" | "completed";

export function getPublishedCompetitions(
  filter: CompetitionStatusFilter = "all",
  env: Record<string, string | undefined> = process.env,
): readonly PublicCompetitionRecord[] {
  const source = isTestFixturesEnabled(env)
    ? [...PUBLIC_COMPETITIONS, ...TEST_FIXTURE_COMPETITIONS]
    : PUBLIC_COMPETITIONS;

  const published = source.filter((comp) => comp.published);

  if (filter === "all") return published;
  if (filter === "upcoming") {
    return published.filter((c) => c.status === "upcoming" || c.status === "open");
  }
  return published.filter((c) => c.status === (filter as PublicCompetitionStatus));
}

export function getPublishedCompetitionBySlug(
  slug: string,
  env: Record<string, string | undefined> = process.env,
): PublicCompetitionRecord | undefined {
  return getPublishedCompetitions("all", env).find((comp) => comp.slug === slug);
}

export function getPublicAchievements(): readonly PublicAchievementRecord[] {
  return PUBLIC_ACHIEVEMENTS.filter((a) => a.published);
}

export function getPublicLeadership(): readonly PublicLeaderRecord[] {
  return PUBLIC_LEADERSHIP.filter((l) => l.approvedForPublic);
}

export function getCommitteeLeadership(
  committeeSlug: CommitteeRecord["slug"],
): readonly PublicLeaderRecord[] {
  return getPublicLeadership().filter(
    (l) =>
      l.committeeSlug === committeeSlug &&
      (l.position === "committee_head" || l.position === "committee_vice_head"),
  );
}

export function getApprovedPartners(): readonly PublicPartnerRecord[] {
  return PUBLIC_PARTNERS.filter((p) => p.approvedForPublic);
}

export function getRecruitmentConfig(): RecruitmentPublicConfig {
  return RECRUITMENT_CONFIG;
}

export function getContactChannels(): ContactChannelsConfig {
  return CONTACT_CHANNELS;
}

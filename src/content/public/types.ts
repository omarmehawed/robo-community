import { type Locale } from "@/i18n";

export type LocalizedText = Record<Locale, string>;

export type CommitteeCategory = "technical" | "operations";

export interface CommitteeRecord {
  slug: "hr" | "pr" | "sm" | "core-tech" | "pi" | "it" | "oc";
  abbreviation: string;
  category: CommitteeCategory;
  name: LocalizedText;
  shortDescription: LocalizedText;
  introduction: LocalizedText;
  responsibilities: Record<Locale, readonly string[]>;
  focusAreas: Record<Locale, readonly string[]>;
}

export type PublicEventStatus = "upcoming" | "ongoing" | "completed" | "cancelled";

export interface PublicEventRecord {
  slug: string;
  published: boolean;
  isFixture?: boolean;
  title: LocalizedText;
  summary: LocalizedText;
  description: LocalizedText;
  dateIso: string;
  location: LocalizedText;
  format: LocalizedText;
  status: PublicEventStatus;
  committeeSlug?: CommitteeRecord["slug"];
  imageUrl?: string;
}

export type PublicCompetitionStatus = "upcoming" | "open" | "ongoing" | "completed" | "cancelled";

export interface PublicCompetitionRecord {
  slug: string;
  published: boolean;
  isFixture?: boolean;
  name: LocalizedText;
  summary: LocalizedText;
  description: LocalizedText;
  category: LocalizedText;
  season: string;
  status: PublicCompetitionStatus;
  verifiedResult?: LocalizedText;
  imageUrl?: string;
}

export type PublicAchievementCategory =
  "competition" | "milestone" | "technical" | "organizational";

export interface PublicAchievementRecord {
  id: string;
  published: boolean;
  category: PublicAchievementCategory;
  title: LocalizedText;
  description: LocalizedText;
  year: string;
  association?: LocalizedText;
}

export type LeadershipPosition =
  "board_head" | "board_vice_head" | "committee_head" | "committee_vice_head";

export interface PublicLeaderRecord {
  id: string;
  approvedForPublic: boolean;
  displayName: LocalizedText;
  position: LeadershipPosition;
  committeeSlug?: CommitteeRecord["slug"];
  avatarUrl?: string;
}

export interface PublicPartnerRecord {
  id: string;
  approvedForPublic: boolean;
  name: LocalizedText;
  description?: LocalizedText;
  logoUrl?: string;
  websiteUrl?: string;
}

export type RecruitmentAvailability = "not_announced" | "announced" | "open" | "closed";

export interface RecruitmentPublicConfig {
  status: RecruitmentAvailability;
  note: LocalizedText;
}

export interface ContactChannelsConfig {
  email?: string;
  telegramUrl?: string;
  location?: LocalizedText;
  socialLinks: readonly {
    id: string;
    label: string;
    url: string;
  }[];
}

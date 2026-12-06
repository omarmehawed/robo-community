import {
  type ContactChannelsConfig,
  type PublicAchievementRecord,
  type PublicCompetitionRecord,
  type PublicEventRecord,
  type PublicLeaderRecord,
  type PublicPartnerRecord,
  type RecruitmentPublicConfig,
} from "./types";

/**
 * Approved public collections.
 *
 * Intentionally EMPTY in production until real, owner-approved records exist.
 * Never add fictional events, competitions, winners, leaders, or partners here.
 * Future CMS integration (Phase 13) will replace these static exports behind
 * src/content/public/repository.ts without modifying page components.
 */
export const PUBLIC_EVENTS: readonly PublicEventRecord[] = [];

export const PUBLIC_COMPETITIONS: readonly PublicCompetitionRecord[] = [];

export const PUBLIC_ACHIEVEMENTS: readonly PublicAchievementRecord[] = [];

export const PUBLIC_LEADERSHIP: readonly PublicLeaderRecord[] = [];

export const PUBLIC_PARTNERS: readonly PublicPartnerRecord[] = [];

export const RECRUITMENT_CONFIG: RecruitmentPublicConfig = {
  status: "not_announced",
  note: {
    en: "Recruitment dates have not been announced yet. Application windows will be shared through official ROBO channels once open.",
    ar: "لم يتم الإعلان عن مواعيد الانضمام الحالية بعد. سيتم الإعلان عن فتح باب التقديم عبر القنوات الرسمية لروبو فور توفره.",
  },
};

export const CONTACT_CHANNELS: ContactChannelsConfig = {
  // Populate only confirmed, owner-approved public contact details.
  socialLinks: [],
};

import {
  type CompetitionStatus,
  type MembershipStatus,
  type ParticipantEligibilityPolicy,
} from "@/generated/prisma/client";
import { type AuthPrincipal, hasPermission, PERMISSIONS } from "@/modules/rbac";

const ALLOWED_COMPETITION_TRANSITIONS: Record<CompetitionStatus, readonly CompetitionStatus[]> = {
  DRAFT: ["SCHEDULED", "REGISTRATION_OPEN", "CANCELLED"],
  SCHEDULED: ["DRAFT", "REGISTRATION_OPEN", "ONGOING", "CANCELLED"],
  REGISTRATION_OPEN: ["REGISTRATION_CLOSED", "SELECTION_IN_PROGRESS", "ONGOING", "CANCELLED"],
  REGISTRATION_CLOSED: ["REGISTRATION_OPEN", "SELECTION_IN_PROGRESS", "ONGOING", "CANCELLED"],
  SELECTION_IN_PROGRESS: ["ONGOING", "COMPLETED", "CANCELLED"],
  ONGOING: ["COMPLETED", "CANCELLED"],
  COMPLETED: [],
  CANCELLED: [],
};

export function isValidCompetitionTransition(
  from: CompetitionStatus,
  to: CompetitionStatus,
): boolean {
  if (from === to) return true;
  return ALLOWED_COMPETITION_TRANSITIONS[from].includes(to);
}

export function isCompetitionPubliclyVisible(comp: {
  isPublic: boolean;
  status: CompetitionStatus;
}): boolean {
  return comp.isPublic && comp.status !== "DRAFT";
}

export function isCompetitionRegistrationOpen(
  comp: {
    status: CompetitionStatus;
    registrationOpensAt: Date | null;
    registrationClosesAt: Date | null;
  },
  now: Date = new Date(),
): boolean {
  if (comp.status !== "REGISTRATION_OPEN") return false;
  if (comp.registrationOpensAt && now < comp.registrationOpensAt) return false;
  if (comp.registrationClosesAt && now > comp.registrationClosesAt) return false;
  return true;
}

export function checkMemberCompetitionEligibility(
  memberStatus: MembershipStatus,
  policy: ParticipantEligibilityPolicy,
  hasApprovedException: boolean,
): { eligible: boolean; reason?: string } {
  if (memberStatus === "ACTIVE") {
    return { eligible: true };
  }
  if (policy === "ACTIVE_WITH_APPROVED_EXCEPTIONS" && hasApprovedException) {
    return { eligible: true };
  }
  return {
    eligible: false,
    reason:
      policy === "ACTIVE_WITH_APPROVED_EXCEPTIONS"
        ? "Inactive or Alumni members require an explicit approved exception for this competition."
        : "Only ACTIVE ROBO members are eligible to participate in this competition.",
  };
}

/**
 * Pure resource-level authorization check for private competition submission files.
 * Prevents IDOR by verifying either review permission or exact participant/team ownership.
 */
export function canUserAccessSubmissionFile(params: {
  actor: AuthPrincipal;
  actorMemberId: string | null;
  submissionOwnerMemberId: string | null;
  activeTeamMemberIds: readonly string[];
}): boolean {
  if (hasPermission(params.actor, PERMISSIONS.COMPETITIONS_SUBMISSIONS_REVIEW)) {
    return true;
  }
  if (
    !hasPermission(params.actor, PERMISSIONS.COMPETITIONS_VIEW, {
      ownerUserId: params.actor.userId,
    })
  ) {
    return false;
  }
  if (!params.actorMemberId) return false;
  if (params.submissionOwnerMemberId && params.submissionOwnerMemberId === params.actorMemberId) {
    return true;
  }
  return params.activeTeamMemberIds.includes(params.actorMemberId);
}

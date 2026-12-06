import { ConflictError } from "@/lib/errors";
import { hasPermission, PERMISSIONS, type AuthPrincipal } from "@/modules/rbac";

export type MembershipStatusValue = "ACTIVE" | "INACTIVE" | "ALUMNI";
export type LeadershipPositionValue =
  "BOARD_HEAD" | "BOARD_VICE_HEAD" | "COMMITTEE_HEAD" | "COMMITTEE_VICE_HEAD";

/**
 * Enforces that Inactive and Alumni members cannot hold an active committee membership.
 */
export function assertEligibleForActiveCommittee(status: MembershipStatusValue): void {
  if (status !== "ACTIVE") {
    throw new ConflictError(
      "Only ACTIVE members may be assigned to or transferred between active committees.",
    );
  }
}

/**
 * Enforces ROBO organizational leadership rules:
 * - Only ACTIVE members can be assigned leadership.
 * - Board Head / Board Vice Head are managed separately (committeeId must be null).
 * - Committee Head / Committee Vice Head must belong actively to the exact committee they lead.
 */
export function assertEligibleForLeadership(params: {
  memberStatus: MembershipStatusValue;
  activeCommitteeId: string | null;
  position: LeadershipPositionValue;
  targetCommitteeId: string | null;
}): void {
  if (params.memberStatus !== "ACTIVE") {
    throw new ConflictError("Only ACTIVE members may hold leadership assignments.");
  }

  const isBoardPosition = params.position === "BOARD_HEAD" || params.position === "BOARD_VICE_HEAD";

  if (isBoardPosition) {
    if (params.targetCommitteeId !== null) {
      throw new ConflictError("Board leadership positions must not be tied to a committee.");
    }
    return;
  }

  // Committee Head or Committee Vice Head
  if (!params.targetCommitteeId) {
    throw new ConflictError("Committee leadership positions require a valid committee.");
  }

  if (params.activeCommitteeId !== params.targetCommitteeId) {
    throw new ConflictError(
      "A Committee Head or Vice Head must be an active member of the committee they lead.",
    );
  }
}

/**
 * Strict private member profile access evaluator:
 * - Platform/all_committees permission grants access to all member profiles.
 * - assigned_committee permission grants access ONLY to members in actor's assigned committee.
 * - own permission grants access ONLY to the actor's own linked member profile.
 */
export function canAccessMemberProfile(
  actor: AuthPrincipal,
  member: { userId: string | null; activeCommitteeId: string | null },
): boolean {
  if (hasPermission(actor, PERMISSIONS.MEMBERS_PROFILE_VIEW_ALL)) {
    return true;
  }

  if (
    member.activeCommitteeId &&
    hasPermission(actor, PERMISSIONS.MEMBERS_PROFILE_VIEW_COMMITTEE, {
      committeeId: member.activeCommitteeId,
    })
  ) {
    return true;
  }

  if (
    member.userId &&
    hasPermission(actor, PERMISSIONS.MEMBERS_PROFILE_VIEW_OWN, {
      ownerUserId: member.userId,
    })
  ) {
    return true;
  }

  return false;
}

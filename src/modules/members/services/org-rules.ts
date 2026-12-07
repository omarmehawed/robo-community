import { ConflictError } from "@/lib/errors";
import { can, PERMISSIONS, type AuthPrincipal, type FunctionalRoleValue } from "@/modules/rbac";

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
 * Enforces ROBO organizational functional-role / leadership rules:
 * - Only ACTIVE members can hold an active Functional Role.
 * - Board Head / Board Vice Head are community-wide (committeeId must be null).
 * - Committee Head / Committee Vice Head / Committee Member must belong actively to the exact committee.
 */
export function assertEligibleForLeadership(params: {
  memberStatus: MembershipStatusValue;
  activeCommitteeId: string | null;
  position: FunctionalRoleValue;
  targetCommitteeId: string | null;
}): void {
  if (params.memberStatus !== "ACTIVE") {
    throw new ConflictError(
      "Only ACTIVE members may hold leadership or functional role assignments.",
    );
  }

  const isBoardPosition = params.position === "BOARD_HEAD" || params.position === "BOARD_VICE_HEAD";

  if (isBoardPosition) {
    if (params.targetCommitteeId !== null) {
      throw new ConflictError("Board leadership positions must not be tied to a committee.");
    }
    return;
  }

  // Committee Head, Committee Vice Head, or Committee Member
  if (!params.targetCommitteeId) {
    throw new ConflictError("Committee-bound functional roles require a valid committee.");
  }

  if (params.activeCommitteeId !== params.targetCommitteeId) {
    throw new ConflictError(
      "A Committee Head, Vice Head, or Member must be an active member of that committee.",
    );
  }
}

/**
 * Strict private member profile access evaluator using the unified RBAC engine:
 * - GLOBAL scope grants access to all member profiles.
 * - COMMITTEE scope grants access ONLY to members in actor's active committee.
 * - OWN scope grants access ONLY to the actor's own linked member profile.
 */
export function canAccessMemberProfile(
  actor: AuthPrincipal,
  member: { userId: string | null; activeCommitteeId: string | null },
): boolean {
  if (
    can(actor, PERMISSIONS.MEMBERS_PRIVATE_PROFILE_VIEW, {
      ...(member.userId ? { ownerUserId: member.userId } : {}),
      ...(member.activeCommitteeId ? { committeeId: member.activeCommitteeId } : {}),
    })
  ) {
    return true;
  }

  if (
    member.userId &&
    can(actor, PERMISSIONS.PROFILE_OWN_VIEW, {
      ownerUserId: member.userId,
    })
  ) {
    return true;
  }

  return false;
}

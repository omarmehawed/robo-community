import { describe, expect, it } from "vitest";
import { ConflictError } from "@/lib/errors";
import {
  assertEligibleForActiveCommittee,
  assertEligibleForLeadership,
  canAccessMemberProfile,
} from "@/modules/members-server";
import { PERMISSIONS, SYSTEM_ROLES, type AuthPrincipal } from "@/modules/rbac";

describe("Phase 6 — Organizational Rules, Leadership Integrity & Member Privacy", () => {
  it("blocks Inactive and Alumni members from active committee assignments", () => {
    expect(() => assertEligibleForActiveCommittee("ACTIVE")).not.toThrow();
    expect(() => assertEligibleForActiveCommittee("INACTIVE")).toThrow(ConflictError);
    expect(() => assertEligibleForActiveCommittee("ALUMNI")).toThrow(ConflictError);
  });

  it("enforces strict Board vs Committee leadership eligibility rules", () => {
    expect(() =>
      assertEligibleForLeadership({
        memberStatus: "ACTIVE",
        activeCommitteeId: "c-core-tech",
        position: "BOARD_HEAD",
        targetCommitteeId: null,
      }),
    ).not.toThrow();

    expect(() =>
      assertEligibleForLeadership({
        memberStatus: "ACTIVE",
        activeCommitteeId: "c-core-tech",
        position: "BOARD_HEAD",
        targetCommitteeId: "c-core-tech",
      }),
    ).toThrow(ConflictError);

    expect(() =>
      assertEligibleForLeadership({
        memberStatus: "ACTIVE",
        activeCommitteeId: "c-core-tech",
        position: "COMMITTEE_HEAD",
        targetCommitteeId: "c-core-tech",
      }),
    ).not.toThrow();

    expect(() =>
      assertEligibleForLeadership({
        memberStatus: "ACTIVE",
        activeCommitteeId: "c-hr",
        position: "COMMITTEE_HEAD",
        targetCommitteeId: "c-core-tech",
      }),
    ).toThrow(ConflictError);

    expect(() =>
      assertEligibleForLeadership({
        memberStatus: "ALUMNI",
        activeCommitteeId: null,
        position: "BOARD_VICE_HEAD",
        targetCommitteeId: null,
      }),
    ).toThrow(ConflictError);
  });

  it("enforces private member profile access across Board Head, Committee Head, Vice Head, and Member", () => {
    const boardHead: AuthPrincipal = {
      userId: "u-board",
      username: "board.head",
      displayName: "Board Head",
      systemRole: SYSTEM_ROLES.STUDENT,
      functionalRole: "BOARD_HEAD",
      membershipStatus: "ACTIVE",
      memberId: "m-board",
      activeCommitteeId: null,
      effectiveGrants: [
        {
          key: PERMISSIONS.MEMBERS_PRIVATE_PROFILE_VIEW,
          scope: "GLOBAL",
          committeeId: null,
          source: "FUNCTIONAL_ROLE",
        },
      ],
      permissions: [PERMISSIONS.MEMBERS_PRIVATE_PROFILE_VIEW],
    };

    const committeeHead: AuthPrincipal = {
      userId: "u-head",
      username: "head",
      displayName: "Core Tech Head",
      systemRole: SYSTEM_ROLES.STUDENT,
      functionalRole: "COMMITTEE_HEAD",
      membershipStatus: "ACTIVE",
      memberId: "m-head",
      activeCommitteeId: "c-core-tech",
      effectiveGrants: [
        {
          key: PERMISSIONS.PROFILE_OWN_VIEW,
          scope: "OWN",
          committeeId: null,
          source: "SYSTEM_ROLE",
        },
        {
          key: PERMISSIONS.MEMBERS_PRIVATE_PROFILE_VIEW,
          scope: "COMMITTEE",
          committeeId: "c-core-tech",
          source: "FUNCTIONAL_ROLE",
        },
      ],
      permissions: [PERMISSIONS.PROFILE_OWN_VIEW, PERMISSIONS.MEMBERS_PRIVATE_PROFILE_VIEW],
    };

    const viceHeadWithoutGrant: AuthPrincipal = {
      userId: "u-vice",
      username: "vice",
      displayName: "Vice Head",
      systemRole: SYSTEM_ROLES.STUDENT,
      functionalRole: "COMMITTEE_VICE_HEAD",
      membershipStatus: "ACTIVE",
      memberId: "m-vice",
      activeCommitteeId: "c-core-tech",
      effectiveGrants: [
        {
          key: PERMISSIONS.PROFILE_OWN_VIEW,
          scope: "OWN",
          committeeId: null,
          source: "SYSTEM_ROLE",
        },
      ],
      permissions: [PERMISSIONS.PROFILE_OWN_VIEW],
    };

    const targetCoreTechMember = { userId: "u-m1", activeCommitteeId: "c-core-tech" };
    const targetHrMember = { userId: "u-m2", activeCommitteeId: "c-hr" };

    expect(canAccessMemberProfile(boardHead, targetCoreTechMember)).toBe(true);
    expect(canAccessMemberProfile(boardHead, targetHrMember)).toBe(true);

    expect(canAccessMemberProfile(committeeHead, targetCoreTechMember)).toBe(true);
    expect(canAccessMemberProfile(committeeHead, targetHrMember)).toBe(false);

    expect(canAccessMemberProfile(viceHeadWithoutGrant, targetCoreTechMember)).toBe(false);
    expect(
      canAccessMemberProfile(viceHeadWithoutGrant, {
        userId: "u-vice",
        activeCommitteeId: "c-core-tech",
      }),
    ).toBe(true);
  });
});

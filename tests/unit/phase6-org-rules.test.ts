import { describe, expect, it } from "vitest";
import { ConflictError } from "@/lib/errors";
import {
  assertEligibleForActiveCommittee,
  assertEligibleForLeadership,
  canAccessMemberProfile,
} from "@/modules/members-server";
import { PERMISSIONS, ROLE_KEYS, type AuthPrincipal } from "@/modules/rbac";

describe("Phase 6 — Organizational Rules, Leadership Integrity & Member Privacy", () => {
  it("blocks Inactive and Alumni members from active committee assignments", () => {
    expect(() => assertEligibleForActiveCommittee("ACTIVE")).not.toThrow();
    expect(() => assertEligibleForActiveCommittee("INACTIVE")).toThrow(ConflictError);
    expect(() => assertEligibleForActiveCommittee("ALUMNI")).toThrow(ConflictError);
  });

  it("enforces strict Board vs Committee leadership eligibility rules", () => {
    // Active member assigned as Board Head (no committeeId) -> allowed
    expect(() =>
      assertEligibleForLeadership({
        memberStatus: "ACTIVE",
        activeCommitteeId: "c-core-tech",
        position: "BOARD_HEAD",
        targetCommitteeId: null,
      }),
    ).not.toThrow();

    // Board position tied to a committee -> rejected
    expect(() =>
      assertEligibleForLeadership({
        memberStatus: "ACTIVE",
        activeCommitteeId: "c-core-tech",
        position: "BOARD_HEAD",
        targetCommitteeId: "c-core-tech",
      }),
    ).toThrow(ConflictError);

    // Committee Head must belong actively to that exact committee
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

    // Alumni or Inactive cannot hold leadership
    expect(() =>
      assertEligibleForLeadership({
        memberStatus: "ALUMNI",
        activeCommitteeId: null,
        position: "BOARD_VICE_HEAD",
        targetCommitteeId: null,
      }),
    ).toThrow(ConflictError);
  });

  it("enforces private member profile access across Admin, Committee Head, Vice Head, and Member", () => {
    const admin: AuthPrincipal = {
      userId: "u-admin",
      username: "admin",
      displayName: "Admin",
      roles: [ROLE_KEYS.ADMIN],
      permissions: [PERMISSIONS.MEMBERS_PROFILE_VIEW_ALL],
    };

    const committeeHead: AuthPrincipal = {
      userId: "u-head",
      username: "head",
      displayName: "Core Tech Head",
      roles: [ROLE_KEYS.MEMBER],
      permissions: [
        PERMISSIONS.MEMBERS_PROFILE_VIEW_OWN,
        PERMISSIONS.MEMBERS_PROFILE_VIEW_COMMITTEE,
      ],
      assignedCommitteeId: "c-core-tech",
    };

    // Committee Vice Head WITHOUT explicit committee view permission cannot access others
    const viceHeadWithoutGrant: AuthPrincipal = {
      userId: "u-vice",
      username: "vice",
      displayName: "Vice Head",
      roles: [ROLE_KEYS.MEMBER],
      permissions: [PERMISSIONS.MEMBERS_PROFILE_VIEW_OWN],
      assignedCommitteeId: "c-core-tech",
    };

    const targetCoreTechMember = { userId: "u-m1", activeCommitteeId: "c-core-tech" };
    const targetHrMember = { userId: "u-m2", activeCommitteeId: "c-hr" };

    expect(canAccessMemberProfile(admin, targetCoreTechMember)).toBe(true);
    expect(canAccessMemberProfile(admin, targetHrMember)).toBe(true);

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

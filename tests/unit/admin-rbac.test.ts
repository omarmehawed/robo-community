import { describe, expect, it } from "vitest";
import { AuthorizationError, ValidationError } from "@/lib/errors";
import { systemSettingsSchema } from "@/modules/admin-server";
import {
  assertValidExternalOverride,
  assertValidFunctionalRolePermission,
  PERMISSIONS,
  requireSuperAdmin,
  SYSTEM_ROLES,
  type AuthPrincipal,
} from "@/modules/rbac";

describe("Admin RBAC Safety Guards & Settings Validation", () => {
  const superAdmin: AuthPrincipal = {
    userId: "u-super",
    username: "superadmin",
    displayName: "Super Admin",
    systemRole: SYSTEM_ROLES.SUPER_ADMIN,
    functionalRole: null,
    membershipStatus: null,
    memberId: null,
    activeCommitteeId: null,
    effectiveGrants: [],
    permissions: [],
  };

  const boardHead: AuthPrincipal = {
    userId: "u-board",
    username: "board.head",
    displayName: "Board Head",
    systemRole: SYSTEM_ROLES.STUDENT,
    functionalRole: "BOARD_HEAD",
    membershipStatus: "ACTIVE",
    memberId: "m-board",
    activeCommitteeId: "c-core-tech",
    effectiveGrants: [],
    permissions: [],
  };

  it("blocks non-SUPER_ADMIN actors from RBAC governance endpoints", () => {
    expect(() => requireSuperAdmin(boardHead)).toThrow(AuthorizationError);
    expect(() => requireSuperAdmin(superAdmin)).not.toThrow();
  });

  it("blocks assigning SUPER_ADMIN-only permissions to Functional Roles or External Overrides", () => {
    expect(() =>
      assertValidFunctionalRolePermission({
        permissionKey: PERMISSIONS.SYSTEM_ROLES_MANAGE,
        scope: "GLOBAL",
      }),
    ).toThrow(AuthorizationError);

    expect(() =>
      assertValidExternalOverride({
        permissionKey: PERMISSIONS.SYSTEM_EXTERNAL_PERMISSIONS_MANAGE,
        effect: "GRANT",
        scope: "GLOBAL",
        committeeId: null,
      }),
    ).toThrow(AuthorizationError);
  });

  it("allows valid scopes on assignable Functional Role permissions", () => {
    expect(() =>
      assertValidFunctionalRolePermission({
        permissionKey: PERMISSIONS.MEMBERS_DIRECTORY_VIEW,
        scope: "COMMITTEE",
      }),
    ).not.toThrow();

    expect(() =>
      assertValidFunctionalRolePermission({
        permissionKey: PERMISSIONS.LEADERSHIP_ASSIGN_BOARD,
        scope: "COMMITTEE",
      }),
    ).toThrow(ValidationError);
  });

  it("validates system settings bounds strictly", () => {
    expect(
      systemSettingsSchema.safeParse({
        platformName: "ROBO Ecosystem",
        defaultLocale: "en",
        sessionStandardHours: 24,
        sessionRememberDays: 14,
        maxConcurrentSessions: 5,
      }).success,
    ).toBe(true);

    expect(
      systemSettingsSchema.safeParse({
        platformName: "R",
        defaultLocale: "fr",
        sessionStandardHours: 0,
        sessionRememberDays: 365,
        maxConcurrentSessions: 50,
      }).success,
    ).toBe(false);
  });
});

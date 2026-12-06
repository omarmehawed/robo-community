import { describe, expect, it } from "vitest";
import { AuthorizationError, ConflictError } from "@/lib/errors";
import {
  assertSafeRolePermissionMutation,
  PROTECTED_SYSTEM_ADMIN_PERMISSIONS,
  systemSettingsSchema,
} from "@/modules/admin-server";
import { PERMISSIONS, ROLE_KEYS } from "@/modules/rbac";

describe("Phase 5 — Admin RBAC Safety Guards & Settings Validation", () => {
  it("prevents revoking critical SYSTEM_ADMIN governance permissions", () => {
    for (const permKey of PROTECTED_SYSTEM_ADMIN_PERMISSIONS) {
      expect(() =>
        assertSafeRolePermissionMutation({
          actorRoles: [ROLE_KEYS.SYSTEM_ADMIN],
          targetRoleKey: ROLE_KEYS.SYSTEM_ADMIN,
          permissionKey: permKey,
          granted: false,
        }),
      ).toThrow(ConflictError);
    }
  });

  it("blocks non-SYSTEM_ADMIN actors from modifying SYSTEM_ADMIN role", () => {
    expect(() =>
      assertSafeRolePermissionMutation({
        actorRoles: [ROLE_KEYS.ADMIN],
        targetRoleKey: ROLE_KEYS.SYSTEM_ADMIN,
        permissionKey: PERMISSIONS.MEMBERS_RECORD_CREATE,
        granted: true,
      }),
    ).toThrow(AuthorizationError);
  });

  it("prevents an administrator from revoking their own admin dashboard or RBAC access", () => {
    expect(() =>
      assertSafeRolePermissionMutation({
        actorRoles: [ROLE_KEYS.ADMIN],
        targetRoleKey: ROLE_KEYS.ADMIN,
        permissionKey: PERMISSIONS.ADMIN_DASHBOARD_VIEW,
        granted: false,
      }),
    ).toThrow(ConflictError);
  });

  it("allows SYSTEM_ADMIN to toggle non-protected permissions on ADMIN and MEMBER roles", () => {
    expect(() =>
      assertSafeRolePermissionMutation({
        actorRoles: [ROLE_KEYS.SYSTEM_ADMIN],
        targetRoleKey: ROLE_KEYS.ADMIN,
        permissionKey: PERMISSIONS.MEMBERS_RECORD_CREATE,
        granted: false,
      }),
    ).not.toThrow();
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

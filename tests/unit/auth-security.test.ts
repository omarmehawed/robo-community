import { describe, expect, it } from "vitest";
import { AuthorizationError } from "@/lib/errors";
import {
  generateOpaqueToken,
  hashOpaqueToken,
  hashPassword,
  SCRYPT_PARAMS,
  verifyPassword,
} from "@/modules/auth/crypto/password";
import {
  changePasswordSchema,
  loginSchema,
  strongPasswordSchema,
} from "@/modules/auth/schemas/auth.schema";
import {
  assertPermission,
  canManageRoleAssignment,
  hasPermission,
  PERMISSIONS,
  ROLE_KEYS,
  type AuthPrincipal,
} from "@/modules/rbac";

describe("Phase 4 — OWASP scrypt Password Hashing & Opaque Tokens", () => {
  it("hashes with OWASP N=2^17, r=8, p=1, unique salts, and verifies cleanly", async () => {
    expect(SCRYPT_PARAMS.N).toBe(131072);
    expect(SCRYPT_PARAMS.r).toBe(8);
    expect(SCRYPT_PARAMS.p).toBe(1);

    const h1 = await hashPassword("Robo#Eng2026!Secure");
    const h2 = await hashPassword("Robo#Eng2026!Secure");

    expect(h1).toMatch(/^scrypt\$N=131072,r=8,p=1\$[^$]+\$[^$]+$/);
    expect(h1).not.toBe(h2); // unique salt per password

    expect(await verifyPassword("Robo#Eng2026!Secure", h1)).toBe(true);
    expect(await verifyPassword("WrongPassword!2026", h1)).toBe(false);
    expect(await verifyPassword("Robo#Eng2026!Secure", "invalid-format")).toBe(false);
  }, 15_000);

  it("generates high-entropy opaque tokens and deterministic SHA-256 hashes", () => {
    const t1 = generateOpaqueToken(32);
    const t2 = generateOpaqueToken(32);
    expect(t1).not.toBe(t2);
    expect(t1.length).toBeGreaterThanOrEqual(40);

    const d1 = hashOpaqueToken(t1);
    const d2 = hashOpaqueToken(t1);
    expect(d1).toBe(d2);
    expect(d1).toMatch(/^[a-f0-9]{64}$/);
  });
});

describe("Phase 4 — Auth Validation & Strong Password Policy", () => {
  it("enforces strong password rules and rejects reusing the current password", () => {
    expect(strongPasswordSchema.safeParse("short1!A").success).toBe(false);
    expect(strongPasswordSchema.safeParse("alllowercase123!").success).toBe(false);
    expect(strongPasswordSchema.safeParse("ALLUPPERCASE123!").success).toBe(false);
    expect(strongPasswordSchema.safeParse("NoNumbersHere!!").success).toBe(false);
    expect(strongPasswordSchema.safeParse("NoSymbols123456").success).toBe(false);
    expect(strongPasswordSchema.safeParse("Valid#Pass2026!").success).toBe(true);

    const samePassword = changePasswordSchema.safeParse({
      currentPassword: "Valid#Pass2026!",
      newPassword: "Valid#Pass2026!",
      confirmNewPassword: "Valid#Pass2026!",
    });
    expect(samePassword.success).toBe(false);
  });

  it("normalizes login usernames to lowercase", () => {
    const parsed = loginSchema.parse({
      username: "  Ahmed.Hassan  ",
      password: "secret",
    });
    expect(parsed.username).toBe("ahmed.hassan");
    expect(parsed.rememberMe).toBe(false);
  });
});

describe("Phase 4 — Centralized RBAC & Anti-Privilege-Escalation", () => {
  const sysAdmin: AuthPrincipal = {
    userId: "u-sys",
    username: "sysadmin",
    displayName: "System Admin",
    roles: [ROLE_KEYS.SYSTEM_ADMIN],
    permissions: Object.values(PERMISSIONS),
  };

  const admin: AuthPrincipal = {
    userId: "u-admin",
    username: "opsadmin",
    displayName: "Admin",
    roles: [ROLE_KEYS.ADMIN],
    permissions: [
      PERMISSIONS.ADMIN_DASHBOARD_VIEW,
      PERMISSIONS.AUTH_ACCOUNT_ACTIVATE,
      PERMISSIONS.AUTH_RECOVERY_APPROVE,
      PERMISSIONS.RBAC_ROLES_VIEW,
    ],
  };

  const committeeHead: AuthPrincipal = {
    userId: "u-head",
    username: "coretech.head",
    displayName: "Core Tech Head",
    roles: [ROLE_KEYS.MEMBER],
    permissions: [PERMISSIONS.MEMBERS_PROFILE_VIEW_OWN, PERMISSIONS.MEMBERS_PROFILE_VIEW_COMMITTEE],
    assignedCommitteeId: "committee-core-tech",
  };

  const member: AuthPrincipal = {
    userId: "u-member",
    username: "student.member",
    displayName: "Member",
    roles: [ROLE_KEYS.MEMBER],
    permissions: [PERMISSIONS.MEMBERS_PROFILE_VIEW_OWN],
  };

  it("enforces own and assigned_committee scopes strictly", () => {
    expect(
      hasPermission(member, PERMISSIONS.MEMBERS_PROFILE_VIEW_OWN, { ownerUserId: "u-member" }),
    ).toBe(true);
    expect(
      hasPermission(member, PERMISSIONS.MEMBERS_PROFILE_VIEW_OWN, { ownerUserId: "u-other" }),
    ).toBe(false);

    expect(
      hasPermission(committeeHead, PERMISSIONS.MEMBERS_PROFILE_VIEW_COMMITTEE, {
        committeeId: "committee-core-tech",
      }),
    ).toBe(true);
    expect(
      hasPermission(committeeHead, PERMISSIONS.MEMBERS_PROFILE_VIEW_COMMITTEE, {
        committeeId: "committee-hr",
      }),
    ).toBe(false);
  });

  it("blocks unauthorized admin access and prevents privilege escalation", () => {
    expect(() => assertPermission(member, PERMISSIONS.ADMIN_DASHBOARD_VIEW)).toThrow(
      AuthorizationError,
    );
    expect(canManageRoleAssignment(member, ROLE_KEYS.ADMIN)).toBe(false);
    expect(canManageRoleAssignment(admin, ROLE_KEYS.SYSTEM_ADMIN)).toBe(false);
    expect(canManageRoleAssignment(sysAdmin, ROLE_KEYS.SYSTEM_ADMIN)).toBe(true);
    expect(canManageRoleAssignment(sysAdmin, ROLE_KEYS.ADMIN)).toBe(true);
  });
});

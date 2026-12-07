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
  emailSchema,
  loginSchema,
  strongPasswordSchema,
} from "@/modules/auth/schemas/auth.schema";
import {
  assertPermission,
  hasPermission,
  isSuperAdmin,
  PERMISSIONS,
  SYSTEM_ROLES,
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
    expect(h1).not.toBe(h2);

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

  it("normalizes login usernames and emails to lowercase", () => {
    const parsedUser = loginSchema.parse({
      username: "  Ahmed.Hassan  ",
      password: "secret",
    });
    expect(parsedUser.username).toBe("ahmed.hassan");
    expect(parsedUser.rememberMe).toBe(false);

    const parsedEmail = loginSchema.parse({
      username: "  Omar.Mehawed@ROBO.org  ",
      password: "secret",
    });
    expect(parsedEmail.username).toBe("omar.mehawed@robo.org");
    expect(emailSchema.safeParse("not-an-email").success).toBe(false);
    expect(emailSchema.safeParse("omar@robo.org").success).toBe(true);
  });
});

describe("Phase 4 — Centralized RBAC & Anti-Privilege-Escalation", () => {
  const superAdmin: AuthPrincipal = {
    userId: "u-sys",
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

  const committeeHead: AuthPrincipal = {
    userId: "u-head",
    username: "coretech.head",
    displayName: "Core Tech Head",
    systemRole: SYSTEM_ROLES.STUDENT,
    functionalRole: "COMMITTEE_HEAD",
    membershipStatus: "ACTIVE",
    memberId: "m-head",
    activeCommitteeId: "committee-core-tech",
    effectiveGrants: [
      {
        key: PERMISSIONS.MEMBERS_PRIVATE_PROFILE_VIEW,
        scope: "COMMITTEE",
        committeeId: "committee-core-tech",
        source: "FUNCTIONAL_ROLE",
      },
      {
        key: PERMISSIONS.PROFILE_OWN_VIEW,
        scope: "OWN",
        committeeId: null,
        source: "SYSTEM_ROLE",
      },
    ],
    permissions: [PERMISSIONS.MEMBERS_PRIVATE_PROFILE_VIEW, PERMISSIONS.PROFILE_OWN_VIEW],
  };

  const studentMember: AuthPrincipal = {
    userId: "u-member",
    username: "student.member",
    displayName: "Member",
    systemRole: SYSTEM_ROLES.STUDENT,
    functionalRole: "COMMITTEE_MEMBER",
    membershipStatus: "ACTIVE",
    memberId: "m-member",
    activeCommitteeId: "committee-core-tech",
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

  it("enforces OWN and COMMITTEE scopes strictly", () => {
    expect(
      hasPermission(studentMember, PERMISSIONS.PROFILE_OWN_VIEW, { ownerUserId: "u-member" }),
    ).toBe(true);
    expect(
      hasPermission(studentMember, PERMISSIONS.PROFILE_OWN_VIEW, { ownerUserId: "u-other" }),
    ).toBe(false);

    expect(
      hasPermission(committeeHead, PERMISSIONS.MEMBERS_PRIVATE_PROFILE_VIEW, {
        committeeId: "committee-core-tech",
      }),
    ).toBe(true);
    expect(
      hasPermission(committeeHead, PERMISSIONS.MEMBERS_PRIVATE_PROFILE_VIEW, {
        committeeId: "committee-hr",
      }),
    ).toBe(false);
  });

  it("blocks unauthorized admin access and prevents privilege escalation", () => {
    expect(() => assertPermission(studentMember, PERMISSIONS.ADMIN_DASHBOARD_VIEW)).toThrow(
      AuthorizationError,
    );
    expect(isSuperAdmin(studentMember)).toBe(false);
    expect(isSuperAdmin(committeeHead)).toBe(false);
    expect(isSuperAdmin(superAdmin)).toBe(true);
    expect(hasPermission(superAdmin, PERMISSIONS.SYSTEM_ROLES_MANAGE)).toBe(true);
  });
});

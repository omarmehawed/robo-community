import { beforeEach, describe, expect, it, vi } from "vitest";
import { AuthorizationError } from "@/lib/errors";
import { changePasswordSchema } from "@/modules/auth/schemas/auth.schema";
import { PERMISSIONS, type AuthPrincipal } from "@/modules/rbac";

const mocks = vi.hoisted(() => ({
  userFindUnique: vi.fn(),
  txUserUpdate: vi.fn(),
  txSessionUpdateMany: vi.fn(),
  txTokenUpdateMany: vi.fn(),
  hashPassword: vi.fn(),
  recordAuditEvent: vi.fn(),
  dispatchSystemTelegramEvent: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({
  getPrismaClient: () => ({
    user: { findUnique: mocks.userFindUnique },
    $transaction: async (fn: (tx: unknown) => Promise<unknown>) =>
      fn({
        user: { update: mocks.txUserUpdate },
        session: { updateMany: mocks.txSessionUpdateMany },
        passwordResetToken: { updateMany: mocks.txTokenUpdateMany },
      }),
  }),
}));

vi.mock("@/modules/auth-server", () => ({
  hashPassword: mocks.hashPassword,
  revokeAllUserSessions: vi.fn(),
  revokeSessionById: vi.fn(),
}));

vi.mock("@/modules/audit", () => ({
  recordAuditEvent: mocks.recordAuditEvent,
}));

vi.mock("@/modules/telegram-server", () => ({
  dispatchSystemTelegramEvent: mocks.dispatchSystemTelegramEvent,
}));

import * as adminUsersService from "@/modules/admin/services/admin-users.service";

function makeActor(systemRole: "SUPER_ADMIN" | "STUDENT"): AuthPrincipal {
  return {
    userId: "actor-1",
    username: "admin",
    displayName: "Admin User",
    accountStatus: "ACTIVE",
    systemRole,
    functionalRole: null,
    memberId: null,
    membershipStatus: null,
    activeCommitteeId: null,
    permissions: [PERMISSIONS.SYSTEM_USERS_MANAGE],
    effectiveGrants: [
      {
        key: PERMISSIONS.SYSTEM_USERS_MANAGE,
        scope: "GLOBAL",
        committeeId: null,
        source: systemRole === "SUPER_ADMIN" ? "SUPER_ADMIN" : "FUNCTIONAL_ROLE",
      },
    ],
  };
}

describe("Admin Direct Password Reset (123456789)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.hashPassword.mockResolvedValue("scrypt:hashed:123456789");
  });

  it("removes legacy recovery-link and force-reset-toggle exports", () => {
    expect("adminTriggerPasswordReset" in adminUsersService).toBe(false);
    expect("adminSetForcePasswordReset" in adminUsersService).toBe(false);
    expect(adminUsersService.ADMIN_DEFAULT_RESET_PASSWORD).toBe("123456789");
  });

  it("resets password to 123456789, sets mustChangePassword, revokes sessions/tokens, and audits without password", async () => {
    mocks.userFindUnique.mockResolvedValue({
      id: "target-1",
      displayName: "Mohamed Adel",
      status: "ACTIVE",
      systemRole: "STUDENT",
    });

    const result = await adminUsersService.adminResetUserPassword(
      makeActor("SUPER_ADMIN"),
      "target-1",
      { ipAddress: "127.0.0.1", userAgent: "Vitest" },
    );

    expect(result.resetAt).toBeInstanceOf(Date);
    expect(mocks.hashPassword).toHaveBeenCalledWith("123456789");
    expect(mocks.txUserUpdate).toHaveBeenCalledWith({
      where: { id: "target-1" },
      data: expect.objectContaining({
        passwordHash: "scrypt:hashed:123456789",
        mustChangePassword: true,
        failedLoginAttempts: 0,
        lockedUntil: null,
      }),
    });
    expect(mocks.txSessionUpdateMany).toHaveBeenCalledWith({
      where: { userId: "target-1", revokedAt: null },
      data: expect.objectContaining({ revokedAt: expect.any(Date) }),
    });
    expect(mocks.txTokenUpdateMany).toHaveBeenCalledWith({
      where: { userId: "target-1", usedAt: null, revokedAt: null },
      data: expect.objectContaining({ revokedAt: expect.any(Date) }),
    });

    expect(mocks.recordAuditEvent).toHaveBeenCalledTimes(1);
    const auditPayload = mocks.recordAuditEvent.mock.calls[0]?.[0] as Record<string, unknown>;
    expect(auditPayload.action).toBe("ADMIN_USER_PASSWORD_RESET");
    expect(JSON.stringify(auditPayload)).not.toContain("123456789");
    expect(mocks.dispatchSystemTelegramEvent).toHaveBeenCalledWith(
      expect.objectContaining({
        templateKey: "SECURITY_ADMIN_PASSWORD_RESET",
        recipientUserIds: ["target-1"],
      }),
    );
  });

  it("forbids non-Super-Admin from resetting a Super Admin account", async () => {
    mocks.userFindUnique.mockResolvedValue({
      id: "super-2",
      displayName: "Super Two",
      status: "ACTIVE",
      systemRole: "SUPER_ADMIN",
    });

    await expect(
      adminUsersService.adminResetUserPassword(makeActor("STUDENT"), "super-2", {}),
    ).rejects.toThrow(AuthorizationError);
    expect(mocks.txUserUpdate).not.toHaveBeenCalled();
  });

  it("blocks reusing 123456789 in changePasswordSchema", () => {
    const parsed = changePasswordSchema.safeParse({
      currentPassword: "OldPassword!123",
      newPassword: "123456789",
      confirmNewPassword: "123456789",
    });
    expect(parsed.success).toBe(false);
  });
});

import { AccountStatus, SystemRole, type PrismaClient } from "../../src/generated/prisma/client";
import { hashPassword } from "../../src/modules/auth/crypto/password";

const DEFAULT_SUPER_ADMIN = {
  firstName: "Omar",
  lastName: "Mehawed",
  displayName: "Omar Mehawed",
  username: "omarmehawed4",
  email: "omarmehawed4@gmail.com",
  password: process.env.SEED_SUPER_ADMIN_PASSWORD?.trim() || "Omar123456789",
} as const;

/**
 * Idempotently seeds the initial ROBO Super Admin account so a freshly deployed
 * database always has an active administrator ready to sign in.
 * Never overwrites an existing account's password on subsequent runs.
 */
export async function seedInitialSuperAdmin(
  prisma: PrismaClient,
): Promise<{ action: "created" | "preserved"; username: string; email: string }> {
  const existing = await prisma.user.findFirst({
    where: {
      OR: [{ email: DEFAULT_SUPER_ADMIN.email }, { username: DEFAULT_SUPER_ADMIN.username }],
    },
    select: { id: true, username: true, email: true, systemRole: true, status: true },
  });

  if (existing) {
    if (
      existing.systemRole !== SystemRole.SUPER_ADMIN ||
      existing.status !== AccountStatus.ACTIVE
    ) {
      await prisma.user.update({
        where: { id: existing.id },
        data: {
          systemRole: SystemRole.SUPER_ADMIN,
          status: AccountStatus.ACTIVE,
        },
      });
    }
    return {
      action: "preserved",
      username: existing.username,
      email: existing.email ?? DEFAULT_SUPER_ADMIN.email,
    };
  }

  const passwordHash = await hashPassword(DEFAULT_SUPER_ADMIN.password);
  const now = new Date();

  const created = await prisma.user.create({
    data: {
      firstName: DEFAULT_SUPER_ADMIN.firstName,
      lastName: DEFAULT_SUPER_ADMIN.lastName,
      displayName: DEFAULT_SUPER_ADMIN.displayName,
      username: DEFAULT_SUPER_ADMIN.username,
      email: DEFAULT_SUPER_ADMIN.email,
      passwordHash,
      passwordChangedAt: new Date(),
      systemRole: SystemRole.SUPER_ADMIN,
      status: AccountStatus.ACTIVE,
    },
    select: { username: true, email: true },
  });

  return {
    action: "created",
    username: created.username,
    email: created.email ?? DEFAULT_SUPER_ADMIN.email,
  };
}

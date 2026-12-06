import { existsSync } from "node:fs";
import path from "node:path";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";
import { AccountStatus, AuditResult, PrismaClient } from "../src/generated/prisma/client";
import { hashPassword } from "../src/modules/auth/crypto/password";
import { strongPasswordSchema, usernameSchema } from "../src/modules/auth/schemas/auth.schema";
import { ROLE_KEYS } from "../src/modules/rbac/constants/permissions";
import { syncRbacCatalog } from "../src/modules/rbac/services/rbac-seed.service";

const envFilePath = path.resolve(process.cwd(), ".env");
if (existsSync(envFilePath) && typeof process.loadEnvFile === "function") {
  process.loadEnvFile(envFilePath);
}

async function main(): Promise<void> {
  // Never accept credentials via command-line arguments (prevents shell history / ps leakage)
  if (process.argv.length > 2) {
    console.error(
      "[bootstrap-admin] Refusing CLI arguments. Provide BOOTSTRAP_ADMIN_USERNAME and BOOTSTRAP_ADMIN_PASSWORD via environment variables only.",
    );
    process.exit(1);
  }

  const rawUsername = process.env.BOOTSTRAP_ADMIN_USERNAME;
  const rawPassword = process.env.BOOTSTRAP_ADMIN_PASSWORD;
  const displayName = (
    process.env.BOOTSTRAP_ADMIN_DISPLAY_NAME ?? "ROBO System Administrator"
  ).trim();

  if (!rawUsername || !rawPassword) {
    console.error(
      "[bootstrap-admin] Missing required environment variables: BOOTSTRAP_ADMIN_USERNAME and BOOTSTRAP_ADMIN_PASSWORD must both be set.",
    );
    process.exit(1);
  }

  const parsedUsername = usernameSchema.safeParse(rawUsername);
  if (!parsedUsername.success) {
    console.error(
      `[bootstrap-admin] Invalid BOOTSTRAP_ADMIN_USERNAME: ${parsedUsername.error.issues[0]?.message}`,
    );
    process.exit(1);
  }

  const parsedPassword = strongPasswordSchema.safeParse(rawPassword);
  if (!parsedPassword.success) {
    console.error(
      `[bootstrap-admin] BOOTSTRAP_ADMIN_PASSWORD does not meet password policy: ${parsedPassword.error.issues[0]?.message}`,
    );
    process.exit(1);
  }

  const connectionString = process.env.DIRECT_URL ?? process.env.DATABASE_URL;
  if (!connectionString) {
    console.error("[bootstrap-admin] DIRECT_URL or DATABASE_URL must be configured.");
    process.exit(1);
  }

  const pool = new Pool({ connectionString, max: 2 });
  const adapter = new PrismaPg(pool);
  const prisma = new PrismaClient({ adapter });

  try {
    await syncRbacCatalog(prisma);

    // Refuse if ANY valid ACTIVE SYSTEM_ADMIN already exists (idempotent safety guard)
    const existingSystemAdmin = await prisma.userRole.findFirst({
      where: {
        role: { key: ROLE_KEYS.SYSTEM_ADMIN },
        user: { status: AccountStatus.ACTIVE },
      },
      select: { id: true, user: { select: { username: true } } },
    });

    if (existingSystemAdmin) {
      console.error(
        `[bootstrap-admin] Refused: an active SYSTEM_ADMIN account already exists (@${existingSystemAdmin.user.username}). Remove temporary bootstrap credentials from your environment.`,
      );
      process.exit(1);
    }

    const existingUsername = await prisma.user.findUnique({
      where: { username: parsedUsername.data },
      select: { id: true },
    });

    if (existingUsername) {
      console.error(
        `[bootstrap-admin] Refused: username @${parsedUsername.data} already exists. Refusing to overwrite an existing account.`,
      );
      process.exit(1);
    }

    const systemAdminRole = await prisma.role.findUnique({
      where: { key: ROLE_KEYS.SYSTEM_ADMIN },
      select: { id: true },
    });

    if (!systemAdminRole) {
      throw new Error("SYSTEM_ADMIN role missing after RBAC catalog sync.");
    }

    const passwordHash = await hashPassword(parsedPassword.data);
    const now = new Date();

    const createdUser = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          username: parsedUsername.data,
          displayName,
          passwordHash,
          status: AccountStatus.ACTIVE,
          passwordChangedAt: now,
        },
        select: { id: true, username: true },
      });

      await tx.userRole.create({
        data: {
          userId: user.id,
          roleId: systemAdminRole.id,
        },
      });

      await tx.auditLog.create({
        data: {
          actorUserId: user.id,
          action: "AUTH_SYSTEM_ADMIN_BOOTSTRAPPED",
          targetType: "User",
          targetId: user.id,
          result: AuditResult.SUCCESS,
          metadata: { role: ROLE_KEYS.SYSTEM_ADMIN },
        },
      });

      return user;
    });

    process.stdout.write(
      `[bootstrap-admin] Initial SYSTEM_ADMIN created cleanly (@${createdUser.username}). IMPORTANT: Unset BOOTSTRAP_ADMIN_USERNAME and BOOTSTRAP_ADMIN_PASSWORD from your environment now.\n`,
    );
  } finally {
    await prisma.$disconnect();
    await pool.end();
  }
}

main().catch((error: unknown) => {
  console.error(
    "[bootstrap-admin] Execution failed:",
    error instanceof Error ? error.message : "Unknown error",
  );
  process.exit(1);
});

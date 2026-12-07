import { existsSync } from "node:fs";
import path from "node:path";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";
import { AccountStatus, AuditResult, PrismaClient } from "../../src/generated/prisma/client";
import { hashPassword } from "../../src/modules/auth/crypto/password";
import { strongPasswordSchema, usernameSchema } from "../../src/modules/auth/schemas/auth.schema";
import { ROLE_KEYS } from "../../src/modules/rbac/constants/permissions";
import { syncRbacCatalog } from "../../src/modules/rbac/services/rbac-seed.service";

const envFilePath = path.resolve(process.cwd(), ".env");
if (existsSync(envFilePath) && typeof process.loadEnvFile === "function") {
  process.loadEnvFile(envFilePath);
}

async function main(): Promise<void> {
  // 1. Refuse CLI arguments to avoid leaking credentials via shell history or process listings
  if (process.argv.length > 2) {
    console.error(
      "[seed:super-admin] Refusing CLI arguments. Provide credentials via environment variables only.",
    );
    process.exit(1);
  }

  // 2. Strict Environment Protection — NEVER allow Production execution
  const nodeEnv = (process.env.NODE_ENV ?? "development").trim().toLowerCase();
  const vercelEnv = (process.env.VERCEL_ENV ?? "").trim().toLowerCase();

  if (nodeEnv === "production" || vercelEnv === "production") {
    console.error(
      "[seed:super-admin] Refused: Super Admin test account seeder cannot run in production.",
    );
    process.exit(1);
  }

  if (nodeEnv !== "development" && nodeEnv !== "test") {
    console.error(
      `[seed:super-admin] Refused: NODE_ENV="${nodeEnv}" is not an approved development or test environment.`,
    );
    process.exit(1);
  }

  if (process.env.ALLOW_SUPER_ADMIN_SEED !== "true") {
    console.error(
      "[seed:super-admin] Refused: explicit opt-in flag ALLOW_SUPER_ADMIN_SEED=true is required.",
    );
    process.exit(1);
  }

  // 3. Validate required credentials from environment variables (never hardcoded)
  const rawUsername = process.env.SEED_SUPER_ADMIN_USERNAME;
  const rawPassword = process.env.SEED_SUPER_ADMIN_PASSWORD;

  if (!rawUsername || !rawPassword) {
    console.error(
      "[seed:super-admin] Missing required environment variables: SEED_SUPER_ADMIN_USERNAME and SEED_SUPER_ADMIN_PASSWORD must both be set.",
    );
    process.exit(1);
  }

  const parsedUsername = usernameSchema.safeParse(rawUsername);
  if (!parsedUsername.success) {
    console.error(
      `[seed:super-admin] Invalid SEED_SUPER_ADMIN_USERNAME: ${parsedUsername.error.issues[0]?.message}`,
    );
    process.exit(1);
  }

  const parsedPassword = strongPasswordSchema.safeParse(rawPassword);
  if (!parsedPassword.success) {
    console.error(
      `[seed:super-admin] SEED_SUPER_ADMIN_PASSWORD does not meet password policy: ${parsedPassword.error.issues[0]?.message}`,
    );
    process.exit(1);
  }

  const connectionString =
    nodeEnv === "test"
      ? (process.env.TEST_DATABASE_URL ?? process.env.DIRECT_URL ?? process.env.DATABASE_URL)
      : (process.env.DIRECT_URL ?? process.env.DATABASE_URL);

  if (!connectionString) {
    console.error("[seed:super-admin] Database URL is not configured.");
    process.exit(1);
  }

  const pool = new Pool({ connectionString, max: 2 });
  const adapter = new PrismaPg(pool);
  const prisma = new PrismaClient({ adapter });

  try {
    // Ensure canonical RBAC catalog (including SYSTEM_ADMIN and all permissions) is synchronized
    await syncRbacCatalog(prisma);

    const systemAdminRole = await prisma.role.findUnique({
      where: { key: ROLE_KEYS.SYSTEM_ADMIN },
      select: { id: true },
    });

    if (!systemAdminRole) {
      throw new Error("Canonical SYSTEM_ADMIN role missing after RBAC catalog sync.");
    }

    // 4. Idempotency & Conflict Safety Check
    const existing = await prisma.user.findUnique({
      where: { username: parsedUsername.data },
      include: {
        userRoles: {
          include: { role: { select: { key: true } } },
        },
      },
    });

    if (existing) {
      const hasSystemAdmin = existing.userRoles.some(
        (ur) => ur.role.key === ROLE_KEYS.SYSTEM_ADMIN,
      );

      if (hasSystemAdmin && existing.status === AccountStatus.ACTIVE) {
        process.stdout.write(
          `[seed:super-admin] Idempotent no-op: @${existing.username} already exists as an ACTIVE ${ROLE_KEYS.SYSTEM_ADMIN}. Existing password and roles preserved.\n`,
        );
        return;
      }

      console.error(
        `[seed:super-admin] Conflict: username @${existing.username} already belongs to an incompatible account (status=${existing.status}, hasSystemAdmin=${hasSystemAdmin}). Refusing to promote or overwrite.`,
      );
      process.exit(1);
    }

    // 5. Hash password using approved Phase 4 crypto.scrypt (N=2^17, r=8, p=1)
    const passwordHash = await hashPassword(parsedPassword.data);
    const now = new Date();

    const created = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          username: parsedUsername.data,
          displayName: "Super Admin",
          passwordHash,
          status: AccountStatus.ACTIVE,
          passwordChangedAt: now,
        },
        select: { id: true, username: true, displayName: true, status: true },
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
          action: "AUTH_SUPER_ADMIN_TEST_SEEDED",
          targetType: "User",
          targetId: user.id,
          result: AuditResult.SUCCESS,
          metadata: {
            role: ROLE_KEYS.SYSTEM_ADMIN,
            environment: nodeEnv,
          },
        },
      });

      return user;
    });

    process.stdout.write(
      `[seed:super-admin] Created Super Admin test account @${created.username} (displayName="${created.displayName}", role=${ROLE_KEYS.SYSTEM_ADMIN}, status=${created.status}, env=${nodeEnv}).\n`,
    );
  } finally {
    await prisma.$disconnect();
    await pool.end();
  }
}

main().catch((error: unknown) => {
  console.error(
    "[seed:super-admin] Execution failed:",
    error instanceof Error ? error.message : "Unknown error",
  );
  process.exit(1);
});

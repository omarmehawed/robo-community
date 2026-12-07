import crypto from "node:crypto";
import { existsSync } from "node:fs";
import path from "node:path";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";
import {
  AccountStatus,
  AuditResult,
  PrismaClient,
  SystemRole,
} from "../src/generated/prisma/client";
import { hashPassword } from "../src/modules/auth/crypto/password";
import {
  emailSchema,
  strongPasswordSchema,
  usernameSchema,
} from "../src/modules/auth/schemas/auth.schema";
import { syncRbacCatalog } from "../src/modules/rbac/services/rbac-seed.service";

const envFilePath = path.resolve(process.cwd(), ".env");
if (existsSync(envFilePath) && typeof process.loadEnvFile === "function") {
  process.loadEnvFile(envFilePath);
}

const DEFAULT_DISPLAY_NAME = "Omar Mehawed";

/**
 * Generates a schema-compliant, unique internal username derived from the email
 * local-part (since `users.username` is a required unique column).
 */
async function generateUniqueInternalUsername(
  prisma: PrismaClient,
  email: string,
): Promise<string> {
  const localPart = email.split("@")[0] ?? "superadmin";
  const sanitized = localPart
    .toLowerCase()
    .replace(/[^a-z0-9._-]/g, ".")
    .replace(/\.+/g, ".")
    .replace(/^[._-]+|[._-]+$/g, "")
    .slice(0, 52);

  const base = sanitized.length >= 3 ? sanitized : "superadmin";
  let candidate = base;

  for (let attempt = 0; attempt < 10; attempt++) {
    const valid = usernameSchema.safeParse(candidate);
    if (valid.success) {
      const existing = await prisma.user.findUnique({
        where: { username: valid.data },
        select: { id: true },
      });
      if (!existing) {
        return valid.data;
      }
    }
    const suffix = crypto.randomBytes(3).toString("hex");
    candidate = `${base.slice(0, 56)}-${suffix}`;
  }

  return `superadmin-${crypto.randomBytes(4).toString("hex")}`;
}

async function main(): Promise<void> {
  // Never accept credentials via command-line arguments (prevents shell history / ps leakage)
  if (process.argv.length > 2) {
    console.error(
      "[bootstrap-admin] Refusing CLI arguments. Provide BOOTSTRAP_ADMIN_EMAIL and BOOTSTRAP_ADMIN_PASSWORD via environment variables only.",
    );
    process.exit(1);
  }

  const rawEmail = process.env.BOOTSTRAP_ADMIN_EMAIL;
  const rawPassword = process.env.BOOTSTRAP_ADMIN_PASSWORD;
  const displayName = (process.env.BOOTSTRAP_ADMIN_DISPLAY_NAME ?? DEFAULT_DISPLAY_NAME).trim();

  if (!rawEmail || !rawPassword) {
    console.error(
      "[bootstrap-admin] Missing required environment variables: BOOTSTRAP_ADMIN_EMAIL and BOOTSTRAP_ADMIN_PASSWORD must both be set.",
    );
    process.exit(1);
  }

  const parsedEmail = emailSchema.safeParse(rawEmail);
  if (!parsedEmail.success) {
    console.error(
      `[bootstrap-admin] Invalid BOOTSTRAP_ADMIN_EMAIL: ${parsedEmail.error.issues[0]?.message}`,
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

    // Refuse if ANY valid ACTIVE SUPER_ADMIN already exists (idempotent safety guard)
    const existingSuperAdmin = await prisma.user.findFirst({
      where: {
        systemRole: SystemRole.SUPER_ADMIN,
        status: AccountStatus.ACTIVE,
      },
      select: { id: true, email: true, username: true },
    });

    if (existingSuperAdmin) {
      const label = existingSuperAdmin.email ?? `@${existingSuperAdmin.username}`;
      console.error(
        `[bootstrap-admin] Refused: an active SUPER_ADMIN account already exists (${label}). Remove temporary bootstrap credentials from your environment.`,
      );
      process.exit(1);
    }

    const existingEmail = await prisma.user.findUnique({
      where: { email: parsedEmail.data },
      select: { id: true },
    });

    if (existingEmail) {
      console.error(
        `[bootstrap-admin] Refused: email ${parsedEmail.data} already exists. Refusing to overwrite an existing account.`,
      );
      process.exit(1);
    }

    const internalUsername = await generateUniqueInternalUsername(prisma, parsedEmail.data);
    const passwordHash = await hashPassword(parsedPassword.data);
    const now = new Date();

    const createdUser = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          username: internalUsername,
          email: parsedEmail.data,
          displayName,
          passwordHash,
          systemRole: SystemRole.SUPER_ADMIN,
          status: AccountStatus.ACTIVE,
          passwordChangedAt: now,
        },
        select: { id: true, email: true, displayName: true },
      });

      await tx.auditLog.create({
        data: {
          actorUserId: user.id,
          action: "AUTH_SUPER_ADMIN_BOOTSTRAPPED",
          targetType: "User",
          targetId: user.id,
          result: AuditResult.SUCCESS,
          metadata: { systemRole: SystemRole.SUPER_ADMIN, email: user.email },
        },
      });

      return user;
    });

    process.stdout.write(
      `[bootstrap-admin] Initial SUPER_ADMIN created cleanly (${createdUser.displayName} <${createdUser.email}>). IMPORTANT: Unset BOOTSTRAP_ADMIN_EMAIL and BOOTSTRAP_ADMIN_PASSWORD from your environment now.\n`,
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

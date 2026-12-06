import { type PrismaClient } from "../../src/generated/prisma/client";

/**
 * Development-only seed data.
 *
 * Guarded against accidental execution in production.
 * Phase 1 intentionally inserts NO fake members or organizational records.
 */
export async function seedDevelopment(prisma: PrismaClient): Promise<void> {
  if (process.env.NODE_ENV === "production") {
    throw new Error("Refusing to execute development seed in production environment.");
  }

  await prisma.$queryRaw`SELECT 1`;
  console.info(
    "[seed:development] Verified database connection. No development fixtures seeded in Phase 1.",
  );
}

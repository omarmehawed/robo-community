import { type PrismaClient } from "../../src/generated/prisma/client";

/**
 * Production-safe, idempotent initialization seed.
 *
 * Phase 1 intentionally inserts NO business records.
 * Future phases will add idempotent upserts here for required system records
 * (e.g., system roles, baseline permissions) without overwriting real data.
 */
export async function seedProduction(prisma: PrismaClient): Promise<void> {
  // Verify database connectivity as a baseline sanity check.
  await prisma.$queryRaw`SELECT 1`;
  console.info(
    "[seed:production] Verified database connection. No business records seeded in Phase 1.",
  );
}

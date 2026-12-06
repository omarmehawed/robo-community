import { type PrismaClient } from "../../src/generated/prisma/client";
import { syncOfficialCommittees } from "../../src/modules/members/services/committee-seed.service";
import { syncRankDefinitions } from "../../src/modules/points/services/rank-seed.service";
import { syncRbacCatalog } from "../../src/modules/rbac/services/rbac-seed.service";

/**
 * Production-safe idempotent seed.
 * Seeds canonical RBAC roles/permissions, 7 official ROBO committees, and 3 official Ranks
 * (zero fake users, zero default passwords, zero invented rank thresholds).
 */
export async function seedProduction(prisma: PrismaClient): Promise<void> {
  await syncRbacCatalog(prisma);
  await syncOfficialCommittees(prisma);
  await syncRankDefinitions(prisma);
  console.info(
    "[seed:production] Synchronized RBAC catalog, 7 official committees, and 3 official ranks.",
  );
}

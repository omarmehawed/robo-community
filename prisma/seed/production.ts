import { type PrismaClient } from "../../src/generated/prisma/client";
import { syncOfficialCommittees } from "../../src/modules/members/services/committee-seed.service";
import { syncRbacCatalog } from "../../src/modules/rbac/services/rbac-seed.service";

/**
 * Production-safe idempotent seed.
 * Seeds canonical RBAC roles/permissions and the 7 official ROBO committees
 * (zero fake users, zero default passwords, zero fake members).
 */
export async function seedProduction(prisma: PrismaClient): Promise<void> {
  await syncRbacCatalog(prisma);
  await syncOfficialCommittees(prisma);
  console.info(
    "[seed:production] Synchronized baseline RBAC roles/permissions and 7 official ROBO committees.",
  );
}

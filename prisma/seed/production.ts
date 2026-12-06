import { type PrismaClient } from "../../src/generated/prisma/client";
import { syncRbacCatalog } from "../../src/modules/rbac/services/rbac-seed.service";

/**
 * Production-safe idempotent seed.
 * Seeds only canonical RBAC roles and permissions (zero fake users, zero default passwords).
 */
export async function seedProduction(prisma: PrismaClient): Promise<void> {
  await syncRbacCatalog(prisma);
  console.info("[seed:production] Synchronized baseline RBAC roles and permissions.");
}

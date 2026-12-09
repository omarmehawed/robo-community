import { type PrismaClient } from "../../src/generated/prisma/client";
import { syncOfficialCommittees } from "../../src/modules/members/services/committee-seed.service";
import { syncRankDefinitions } from "../../src/modules/points/services/rank-seed.service";
import { syncRbacCatalog } from "../../src/modules/rbac/services/rbac-seed.service";
import { seedTelegramMessageTemplates } from "../../src/modules/telegram/services/telegram-template-seed.service";
import { seedInitialSuperAdmin } from "./super-admin";

/**
 * Production-safe idempotent seed.
 * Seeds canonical RBAC roles/permissions, 7 official ROBO committees, 3 official Ranks,
 * and 39 Arabic single-language Telegram system message templates.
 */
export async function seedProduction(prisma: PrismaClient): Promise<void> {
  await syncRbacCatalog(prisma);
  await syncOfficialCommittees(prisma);
  await syncRankDefinitions(prisma);
  const tplResult = await seedTelegramMessageTemplates(prisma);
  const adminResult = await seedInitialSuperAdmin(prisma);
  console.info(
    `[seed:production] Synchronized RBAC catalog, 7 committees, 3 ranks, ${tplResult.total} Telegram templates (created=${tplResult.created}, preserved=${tplResult.preserved}), and Super Admin @${adminResult.username} (${adminResult.action}).`,
  );
}

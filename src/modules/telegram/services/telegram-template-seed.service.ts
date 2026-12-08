import {
  type PrismaClient,
  type TelegramTemplateCategory,
  type TelegramTemplateLanguage,
} from "@/generated/prisma/client";
import { SYSTEM_TELEGRAM_TEMPLATES } from "../constants/system-templates";

/**
 * Idempotent TelegramMessageTemplateSeeder.
 *
 * - Creates every missing system template in Arabic (language = AR, single title & single body).
 * - Updates safe system metadata (defaultTitle, defaultBody, supportedVariables, triggerModule, isTriggerActive)
 *   WITHOUT overwriting administrator-customized title, body, language, or isEnabled state.
 * - Never deletes historical delivery logs or existing customized templates.
 */
export async function seedTelegramMessageTemplates(
  prisma: PrismaClient,
): Promise<{ created: number; preserved: number; total: number }> {
  const existing = await prisma.telegramMessageTemplate.findMany({
    select: { templateKey: true },
  });
  const existingKeys = new Set(existing.map((row) => row.templateKey));

  let created = 0;
  let preserved = 0;

  for (const tpl of SYSTEM_TELEGRAM_TEMPLATES) {
    if (!existingKeys.has(tpl.templateKey)) {
      await prisma.telegramMessageTemplate.create({
        data: {
          templateKey: tpl.templateKey,
          eventKey: tpl.eventKey,
          category: tpl.category as TelegramTemplateCategory,
          language: tpl.language as TelegramTemplateLanguage,
          title: tpl.title,
          body: tpl.body,
          defaultTitle: tpl.title,
          defaultBody: tpl.body,
          supportedVariables: [...tpl.supportedVariables],
          triggerModule: tpl.triggerModule,
          isEnabled: tpl.defaultEnabled,
          isTriggerActive: tpl.isTriggerActive,
          isSystemTemplate: true,
        },
      });
      created += 1;
    } else {
      // Preserve admin-edited title, body, language, and isEnabled!
      await prisma.telegramMessageTemplate.update({
        where: { templateKey: tpl.templateKey },
        data: {
          category: tpl.category as TelegramTemplateCategory,
          defaultTitle: tpl.title,
          defaultBody: tpl.body,
          supportedVariables: [...tpl.supportedVariables],
          triggerModule: tpl.triggerModule,
          isTriggerActive: tpl.isTriggerActive,
        },
      });
      preserved += 1;
    }
  }

  return { created, preserved, total: SYSTEM_TELEGRAM_TEMPLATES.length };
}

import "server-only";
import { z } from "zod";
import { AuditResult } from "@/generated/prisma/client";
import { ValidationError } from "@/lib/errors";
import { getPrismaClient } from "@/lib/prisma";
import { recordAuditEvent } from "@/modules/audit";
import { assertPermission, PERMISSIONS, type AuthPrincipal } from "@/modules/rbac";

export const systemSettingsSchema = z.object({
  platformName: z.string().trim().min(2).max(120),
  defaultLocale: z.enum(["en", "ar"]),
  sessionStandardHours: z.coerce.number().int().min(1).max(72),
  sessionRememberDays: z.coerce.number().int().min(1).max(30),
  maxConcurrentSessions: z.coerce.number().int().min(1).max(10),
});

export type SystemSettingsValues = z.infer<typeof systemSettingsSchema>;

export const DEFAULT_SYSTEM_SETTINGS: SystemSettingsValues = {
  platformName: "ROBO Ecosystem",
  defaultLocale: "en",
  sessionStandardHours: 24,
  sessionRememberDays: 14,
  maxConcurrentSessions: 5,
};

const SETTING_META: Record<keyof SystemSettingsValues, { key: string; category: string }> = {
  platformName: { key: "general.platform_name", category: "general" },
  defaultLocale: { key: "localization.default_locale", category: "localization" },
  sessionStandardHours: { key: "security.session_standard_hours", category: "security" },
  sessionRememberDays: { key: "security.session_remember_days", category: "security" },
  maxConcurrentSessions: { key: "security.max_concurrent_sessions", category: "security" },
};

export async function getSystemSettings(actor: AuthPrincipal): Promise<SystemSettingsValues> {
  assertPermission(actor, PERMISSIONS.SYSTEM_SETTINGS_VIEW);

  const prisma = getPrismaClient();
  const rows = await prisma.systemSetting.findMany({
    where: {
      key: { in: Object.values(SETTING_META).map((m) => m.key) },
    },
  });

  const map = new Map(rows.map((r) => [r.key, r.value]));
  const candidate = {
    platformName: map.get(SETTING_META.platformName.key) ?? DEFAULT_SYSTEM_SETTINGS.platformName,
    defaultLocale: map.get(SETTING_META.defaultLocale.key) ?? DEFAULT_SYSTEM_SETTINGS.defaultLocale,
    sessionStandardHours:
      map.get(SETTING_META.sessionStandardHours.key) ??
      DEFAULT_SYSTEM_SETTINGS.sessionStandardHours,
    sessionRememberDays:
      map.get(SETTING_META.sessionRememberDays.key) ?? DEFAULT_SYSTEM_SETTINGS.sessionRememberDays,
    maxConcurrentSessions:
      map.get(SETTING_META.maxConcurrentSessions.key) ??
      DEFAULT_SYSTEM_SETTINGS.maxConcurrentSessions,
  };

  const parsed = systemSettingsSchema.safeParse(candidate);
  return parsed.success ? parsed.data : DEFAULT_SYSTEM_SETTINGS;
}

export async function updateSystemSettings(
  actor: AuthPrincipal,
  rawInput: SystemSettingsValues,
  meta: { ipAddress?: string | null; userAgent?: string | null },
): Promise<SystemSettingsValues> {
  assertPermission(actor, PERMISSIONS.SYSTEM_SETTINGS_MANAGE);

  const parsed = systemSettingsSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError(parsed.error.issues[0]?.message ?? "Invalid system settings.");
  }

  const values = parsed.data;
  const prisma = getPrismaClient();

  await prisma.$transaction(async (tx) => {
    for (const [field, def] of Object.entries(SETTING_META) as [
      keyof SystemSettingsValues,
      { key: string; category: string },
    ][]) {
      await tx.systemSetting.upsert({
        where: { key: def.key },
        update: {
          category: def.category,
          value: values[field],
          updatedById: actor.userId,
        },
        create: {
          key: def.key,
          category: def.category,
          value: values[field],
          updatedById: actor.userId,
        },
      });
    }
  });

  await recordAuditEvent({
    actorUserId: actor.userId,
    action: "SETTINGS_SYSTEM_UPDATED",
    targetType: "SystemSetting",
    targetId: "platform",
    result: AuditResult.SUCCESS,
    ipAddress: meta.ipAddress ?? null,
    userAgent: meta.userAgent ?? null,
    metadata: { updatedKeys: Object.values(SETTING_META).map((m) => m.key) },
  });

  return values;
}

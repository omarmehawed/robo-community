import "server-only";
import { AuditResult, type TelegramConnectionStatus } from "@/generated/prisma/client";
import {
  decryptSecretWithKeyring,
  encryptSecretWithKeyring,
  loadKeyringFromEnv,
} from "@/lib/crypto/secret-box";
import { AppError, ValidationError } from "@/lib/errors";
import { getPrismaClient } from "@/lib/prisma";
import { recordAuditEvent } from "@/modules/audit";
import { assertPermission, PERMISSIONS, type AuthPrincipal } from "@/modules/rbac";
import { deleteTelegramWebhook, getTelegramBotMe } from "./bot-api.client";

export interface TelegramBotRuntimeConfig {
  configId: string;
  botToken: string;
  apiBaseUrl: string;
  botTelegramId: string | null;
  botUsername: string | null;
  botDisplayName: string | null;
  botLogoFileId: string | null;
  integrationEnabled: boolean;
  connectionStatus: TelegramConnectionStatus;
  webhookUrl: string | null;
}

export interface SafeTelegramBotConfigSummary {
  hasBotToken: boolean;
  maskedTokenHint: string | null;
  botTokenKeyVersion: string | null;
  hasWebhookSecret: boolean;
  maskedWebhookHint: string | null;
  botTelegramId: string | null;
  botUsername: string | null;
  botDisplayName: string | null;
  botLogoFileId: string | null;
  apiBaseUrl: string;
  integrationEnabled: boolean;
  webhookUrl: string | null;
  connectionStatus: TelegramConnectionStatus;
  lastHealthCheckAt: Date | null;
  lastHealthError: string | null;
  lastWebhookUpdateAt: Date | null;
  encryptionReady: boolean;
}

export function requireTelegramSecretKeyring() {
  const keyring = loadKeyringFromEnv();
  if (!keyring) {
    throw new AppError({
      code: "EXTERNAL_SERVICE_ERROR",
      httpStatus: 503,
      message:
        "SECRET_ENCRYPTION_KEY (32 bytes) is not configured in environment variables. Configure it before storing or decrypting Telegram credentials.",
      expose: true,
    });
  }
  return keyring;
}

export async function getOrCreateTelegramBotConfigRow() {
  const prisma = getPrismaClient();
  return prisma.telegramBotConfig.upsert({
    where: { singletonKey: "DEFAULT" },
    create: { singletonKey: "DEFAULT" },
    update: {},
  });
}

/**
 * Centralized server-only runtime configuration loader for ALL Telegram features:
 * notifications, outbox dispatch, webhooks, health checks, password recovery,
 * security alerts, and Telegram Login.
 *
 * Strictly reads encrypted credentials from PostgreSQL (never from TELEGRAM_BOT_TOKEN env).
 */
export async function getActiveTelegramBotRuntimeConfig(options?: {
  requireEnabled?: boolean;
}): Promise<TelegramBotRuntimeConfig | null> {
  const prisma = getPrismaClient();
  const config = await prisma.telegramBotConfig.findUnique({
    where: { singletonKey: "DEFAULT" },
  });
  if (!config || !config.encryptedBotToken) {
    return null;
  }
  if (options?.requireEnabled && !config.integrationEnabled) {
    return null;
  }

  const keyring = loadKeyringFromEnv();
  if (!keyring) {
    return null;
  }

  try {
    const botToken = decryptSecretWithKeyring(config.encryptedBotToken, keyring);
    return {
      configId: config.id,
      botToken,
      apiBaseUrl: config.apiBaseUrl,
      botTelegramId: config.botTelegramId ? config.botTelegramId.toString() : null,
      botUsername: config.botUsername,
      botDisplayName: config.botDisplayName,
      botLogoFileId: config.botLogoFileId,
      integrationEnabled: config.integrationEnabled,
      connectionStatus: config.connectionStatus,
      webhookUrl: config.webhookUrl,
    };
  } catch {
    return null;
  }
}

/**
 * Safe non-secret projection for Admin UI & server summaries.
 * NEVER returns encryptedBotToken, encryptedWebhookSecret, or plaintext tokens.
 */
export async function getSafeTelegramBotConfigSummary(): Promise<SafeTelegramBotConfigSummary> {
  const config = await getOrCreateTelegramBotConfigRow();
  return {
    hasBotToken: Boolean(config.encryptedBotToken),
    maskedTokenHint: config.maskedTokenHint,
    botTokenKeyVersion: config.botTokenKeyVersion,
    hasWebhookSecret: Boolean(config.encryptedWebhookSecret),
    maskedWebhookHint: config.maskedWebhookHint,
    botTelegramId: config.botTelegramId ? config.botTelegramId.toString() : null,
    botUsername: config.botUsername,
    botDisplayName: config.botDisplayName,
    botLogoFileId: config.botLogoFileId,
    apiBaseUrl: config.apiBaseUrl,
    integrationEnabled: config.integrationEnabled,
    webhookUrl: config.webhookUrl,
    connectionStatus: config.connectionStatus,
    lastHealthCheckAt: config.lastHealthCheckAt,
    lastHealthError: config.lastHealthError,
    lastWebhookUpdateAt: config.lastWebhookUpdateAt,
    encryptionReady: Boolean(loadKeyringFromEnv()),
  };
}

/**
 * Saves or updates Telegram Bot Setup from the Admin Control Center.
 * - When a Bot Token is provided, validates it live via Telegram's `getMe` API first.
 * - Retrieves authoritative botUsername and botTelegramId from Telegram (never trusting frontend input).
 * - Encrypts the token at rest with AES-256-GCM using SECRET_ENCRYPTION_KEY.
 * - Never logs or returns the plaintext token.
 */
export async function saveTelegramBotSetup(
  actor: AuthPrincipal,
  input: {
    botToken?: string;
    botDisplayName?: string;
    webhookSecret?: string;
    integrationEnabled: boolean;
  },
  meta: { ipAddress?: string | null; userAgent?: string | null },
): Promise<SafeTelegramBotConfigSummary> {
  assertPermission(actor, PERMISSIONS.TELEGRAM_CREDENTIALS_MANAGE);

  const keyring = requireTelegramSecretKeyring();
  const existing = await getOrCreateTelegramBotConfigRow();
  const prisma = getPrismaClient();

  const rawToken = input.botToken?.trim() ?? "";
  const customDisplayName = input.botDisplayName?.trim() ?? "";
  const rawWebhookSecret = input.webhookSecret?.trim() ?? "";

  if (customDisplayName.length > 120) {
    throw new ValidationError("Bot display name must be 120 characters or fewer.");
  }

  const updateData: Record<string, unknown> = {
    integrationEnabled: input.integrationEnabled,
    updatedById: actor.userId,
  };

  if (rawToken.length > 0) {
    const meRes = await getTelegramBotMe(rawToken, existing.apiBaseUrl);
    if (!meRes.ok || !meRes.result) {
      const safeErr =
        meRes.errorCategory === "UNAUTHORIZED"
          ? "Invalid Telegram Bot Token. Please verify the token from @BotFather and try again."
          : (meRes.safeErrorMessage ?? "Could not verify Telegram Bot Token with Telegram API.");

      await prisma.telegramBotConfig.update({
        where: { id: existing.id },
        data: {
          connectionStatus: "MISCONFIGURED" as TelegramConnectionStatus,
          lastHealthCheckAt: new Date(),
          lastHealthError: safeErr,
          updatedById: actor.userId,
        },
      });

      await recordAuditEvent({
        actorUserId: actor.userId,
        action: "TELEGRAM_BOT_TOKEN_VALIDATION_FAILED",
        targetType: "TelegramBotConfig",
        targetId: existing.id,
        result: AuditResult.FAILURE,
        ipAddress: meta.ipAddress ?? null,
        userAgent: meta.userAgent ?? null,
        metadata: { errorCategory: meRes.errorCategory },
      });

      throw new ValidationError(safeErr);
    }

    const enc = encryptSecretWithKeyring(rawToken, keyring);
    updateData.encryptedBotToken = enc.ciphertext;
    updateData.botTokenKeyVersion = enc.keyVersion;
    updateData.maskedTokenHint = enc.maskedHint;
    updateData.botTelegramId = BigInt(meRes.result.id);
    updateData.botUsername = meRes.result.username ?? null;
    updateData.botDisplayName = customDisplayName || meRes.result.first_name;
    updateData.connectionStatus = "CONNECTED" as TelegramConnectionStatus;
    updateData.lastHealthCheckAt = new Date();
    updateData.lastHealthError = null;
  } else if (customDisplayName.length > 0) {
    updateData.botDisplayName = customDisplayName;
  }

  if (rawWebhookSecret.length > 0) {
    const encSec = encryptSecretWithKeyring(rawWebhookSecret, keyring);
    updateData.encryptedWebhookSecret = encSec.ciphertext;
    updateData.webhookSecretKeyVersion = encSec.keyVersion;
    updateData.maskedWebhookHint = encSec.maskedHint;
  }

  await prisma.telegramBotConfig.update({
    where: { id: existing.id },
    data: updateData,
  });

  await recordAuditEvent({
    actorUserId: actor.userId,
    action: "TELEGRAM_CREDENTIALS_UPDATED",
    targetType: "TelegramBotConfig",
    targetId: existing.id,
    result: AuditResult.SUCCESS,
    ipAddress: meta.ipAddress ?? null,
    userAgent: meta.userAgent ?? null,
    metadata: {
      replacedToken: rawToken.length > 0,
      updatedDisplayName: customDisplayName.length > 0,
      replacedWebhookSecret: rawWebhookSecret.length > 0,
      integrationEnabled: input.integrationEnabled,
      keyVersion: keyring.activeVersion,
    },
  });

  return getSafeTelegramBotConfigSummary();
}

/**
 * Disconnects the configured Telegram bot cleanly without deleting any
 * message templates, linked accounts, or delivery history.
 */
export async function disconnectTelegramBot(
  actor: AuthPrincipal,
  meta: { ipAddress?: string | null; userAgent?: string | null },
): Promise<SafeTelegramBotConfigSummary> {
  assertPermission(actor, PERMISSIONS.TELEGRAM_CREDENTIALS_MANAGE);

  const existing = await getOrCreateTelegramBotConfigRow();

  // Best-effort webhook removal before clearing the encrypted token
  const runtime = await getActiveTelegramBotRuntimeConfig({ requireEnabled: false });
  if (runtime?.botToken && existing.webhookUrl) {
    try {
      await deleteTelegramWebhook(runtime.botToken, runtime.apiBaseUrl);
    } catch {
      // Non-fatal during disconnect
    }
  }

  const prisma = getPrismaClient();
  await prisma.telegramBotConfig.update({
    where: { id: existing.id },
    data: {
      encryptedBotToken: null,
      botTokenKeyVersion: null,
      maskedTokenHint: null,
      botTelegramId: null,
      botUsername: null,
      webhookUrl: null,
      integrationEnabled: false,
      connectionStatus: "DISCONNECTED" as TelegramConnectionStatus,
      lastHealthError: null,
      updatedById: actor.userId,
    },
  });

  await recordAuditEvent({
    actorUserId: actor.userId,
    action: "TELEGRAM_BOT_DISCONNECTED",
    targetType: "TelegramBotConfig",
    targetId: existing.id,
    result: AuditResult.SUCCESS,
    ipAddress: meta.ipAddress ?? null,
    userAgent: meta.userAgent ?? null,
    metadata: { preservedTemplatesAndHistory: true },
  });

  return getSafeTelegramBotConfigSummary();
}

/**
 * Updates or removes the uploaded bot/community logo stored via ROBO FileAsset storage.
 */
export async function updateTelegramBotLogo(
  actor: AuthPrincipal,
  logoFileId: string | null,
  meta: { ipAddress?: string | null; userAgent?: string | null },
): Promise<SafeTelegramBotConfigSummary> {
  assertPermission(actor, PERMISSIONS.TELEGRAM_CREDENTIALS_MANAGE);

  const existing = await getOrCreateTelegramBotConfigRow();
  const prisma = getPrismaClient();
  await prisma.telegramBotConfig.update({
    where: { id: existing.id },
    data: {
      botLogoFileId: logoFileId,
      updatedById: actor.userId,
    },
  });

  await recordAuditEvent({
    actorUserId: actor.userId,
    action: "TELEGRAM_BOT_LOGO_UPDATED",
    targetType: "TelegramBotConfig",
    targetId: existing.id,
    result: AuditResult.SUCCESS,
    ipAddress: meta.ipAddress ?? null,
    userAgent: meta.userAgent ?? null,
    metadata: { hasLogo: Boolean(logoFileId) },
  });

  return getSafeTelegramBotConfigSummary();
}

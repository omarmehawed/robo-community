import "server-only";
import crypto from "node:crypto";
import { after } from "next/server";
import {
  type AnnouncementAudience,
  type AnnouncementStatus,
  AuditResult,
  type NotificationCategory,
  type TelegramChatType,
  type TelegramConnectionStatus,
} from "@/generated/prisma/client";
import { getServerEnv } from "@/config/env.server";
import {
  constantTimeTokenEqual,
  decryptSecretWithKeyring,
  encryptSecretWithKeyring,
  loadKeyringFromEnv,
  rotateEncryptedSecret,
} from "@/lib/crypto/secret-box";
import { AppError, ConflictError, NotFoundError, ValidationError } from "@/lib/errors";
import { getPrismaClient } from "@/lib/prisma";
import { recordAuditEvent } from "@/modules/audit";
import { approvePasswordResetRequest } from "@/modules/auth-server";
import { type AuthPrincipal, assertPermission, PERMISSIONS } from "@/modules/rbac";
import {
  deleteTelegramWebhook,
  getTelegramBotMe,
  getTelegramWebhookInfo,
  sendTelegramMessage,
  setTelegramWebhook,
} from "./bot-api.client";
import { enqueueTelegramDelivery, processTelegramOutboxBatch } from "./outbox.service";
import {
  escapeTelegramHtml,
  SUPPORTED_TEMPLATE_VARIABLES,
  validateTemplateVariables,
} from "./template-engine";

function requireKeyring() {
  const keyring = loadKeyringFromEnv();
  if (!keyring) {
    throw new AppError({
      code: "EXTERNAL_SERVICE_ERROR",
      httpStatus: 503,
      message:
        "SECRET_ENCRYPTION_KEY (32 bytes) is not configured in environment variables. Configure it before storing Telegram credentials.",
      expose: true,
    });
  }
  return keyring;
}

async function getOrCreateBotConfigRow() {
  const prisma = getPrismaClient();
  return prisma.telegramBotConfig.upsert({
    where: { singletonKey: "DEFAULT" },
    create: { singletonKey: "DEFAULT" },
    update: {},
  });
}

export async function saveTelegramCredentials(
  actor: AuthPrincipal,
  input: { botToken?: string; webhookSecret?: string; integrationEnabled: boolean },
  meta: { ipAddress?: string | null; userAgent?: string | null },
) {
  assertPermission(actor, PERMISSIONS.TELEGRAM_CREDENTIALS_MANAGE);

  const keyring = requireKeyring();
  const existing = await getOrCreateBotConfigRow();

  const updateData: Record<string, unknown> = {
    integrationEnabled: input.integrationEnabled,
    updatedById: actor.userId,
  };

  if (input.botToken && input.botToken.trim().length > 0) {
    const enc = encryptSecretWithKeyring(input.botToken.trim(), keyring);
    updateData.encryptedBotToken = enc.ciphertext;
    updateData.botTokenKeyVersion = enc.keyVersion;
    updateData.maskedTokenHint = enc.maskedHint;
    updateData.connectionStatus = "DISCONNECTED" as TelegramConnectionStatus;
  }

  if (input.webhookSecret && input.webhookSecret.trim().length > 0) {
    const encSec = encryptSecretWithKeyring(input.webhookSecret.trim(), keyring);
    updateData.encryptedWebhookSecret = encSec.ciphertext;
    updateData.webhookSecretKeyVersion = encSec.keyVersion;
    updateData.maskedWebhookHint = encSec.maskedHint;
  }

  const prisma = getPrismaClient();
  const updated = await prisma.telegramBotConfig.update({
    where: { id: existing.id },
    data: updateData,
  });

  await recordAuditEvent({
    actorUserId: actor.userId,
    action: "TELEGRAM_CREDENTIALS_UPDATED",
    targetType: "TelegramBotConfig",
    targetId: updated.id,
    result: AuditResult.SUCCESS,
    ipAddress: meta.ipAddress ?? null,
    userAgent: meta.userAgent ?? null,
    metadata: {
      replacedToken: Boolean(input.botToken?.trim()),
      replacedWebhookSecret: Boolean(input.webhookSecret?.trim()),
      integrationEnabled: updated.integrationEnabled,
      keyVersion: keyring.activeVersion,
    },
  });

  return updated;
}

export async function rotateStoredTelegramEncryption(
  actor: AuthPrincipal,
  meta: { ipAddress?: string | null; userAgent?: string | null },
) {
  assertPermission(actor, PERMISSIONS.TELEGRAM_CREDENTIALS_MANAGE);
  const keyring = requireKeyring();
  const config = await getOrCreateBotConfigRow();

  const updateData: Record<string, unknown> = { updatedById: actor.userId };
  if (config.encryptedBotToken) {
    const rotated = rotateEncryptedSecret(config.encryptedBotToken, keyring);
    updateData.encryptedBotToken = rotated.ciphertext;
    updateData.botTokenKeyVersion = rotated.keyVersion;
  }
  if (config.encryptedWebhookSecret) {
    const rotatedSec = rotateEncryptedSecret(config.encryptedWebhookSecret, keyring);
    updateData.encryptedWebhookSecret = rotatedSec.ciphertext;
    updateData.webhookSecretKeyVersion = rotatedSec.keyVersion;
  }

  const prisma = getPrismaClient();
  await prisma.telegramBotConfig.update({ where: { id: config.id }, data: updateData });

  await recordAuditEvent({
    actorUserId: actor.userId,
    action: "TELEGRAM_ENCRYPTION_KEY_ROTATED",
    targetType: "TelegramBotConfig",
    targetId: config.id,
    result: AuditResult.SUCCESS,
    ipAddress: meta.ipAddress ?? null,
    userAgent: meta.userAgent ?? null,
    metadata: { activeKeyVersion: keyring.activeVersion },
  });
}

export async function testTelegramBotConnection(
  actor: AuthPrincipal,
  meta: { ipAddress?: string | null; userAgent?: string | null },
) {
  assertPermission(actor, PERMISSIONS.TELEGRAM_CREDENTIALS_MANAGE);

  const keyring = requireKeyring();
  const config = await getOrCreateBotConfigRow();
  if (!config.encryptedBotToken) {
    throw new ValidationError("No Telegram Bot Token is configured yet.");
  }

  const botToken = decryptSecretWithKeyring(config.encryptedBotToken, keyring);
  const [meRes, whRes] = await Promise.all([
    getTelegramBotMe(botToken, config.apiBaseUrl),
    getTelegramWebhookInfo(botToken, config.apiBaseUrl),
  ]);

  const prisma = getPrismaClient();
  let nextStatus: TelegramConnectionStatus = "UNAVAILABLE";
  let lastError: string | null = null;

  if (meRes.ok && meRes.result) {
    nextStatus = whRes.ok && whRes.result?.last_error_message ? "WEBHOOK_ERROR" : "CONNECTED";
    lastError = whRes.result?.last_error_message ?? null;
  } else if (meRes.errorCategory === "UNAUTHORIZED") {
    nextStatus = "MISCONFIGURED";
    lastError = meRes.safeErrorMessage ?? "Invalid bot token.";
  } else {
    nextStatus = "UNAVAILABLE";
    lastError = meRes.safeErrorMessage ?? "Could not reach Telegram Bot API.";
  }

  const updated = await prisma.telegramBotConfig.update({
    where: { id: config.id },
    data: {
      connectionStatus: nextStatus,
      lastHealthCheckAt: new Date(),
      lastHealthError: lastError,
      ...(meRes.ok && meRes.result
        ? {
            botTelegramId: BigInt(meRes.result.id),
            botUsername: meRes.result.username ?? null,
            botDisplayName: meRes.result.first_name,
          }
        : {}),
      ...(whRes.ok && whRes.result ? { webhookUrl: whRes.result.url || null } : {}),
    },
  });

  await recordAuditEvent({
    actorUserId: actor.userId,
    action: "TELEGRAM_HEALTH_CHECKED",
    targetType: "TelegramBotConfig",
    targetId: config.id,
    result: meRes.ok ? AuditResult.SUCCESS : AuditResult.FAILURE,
    ipAddress: meta.ipAddress ?? null,
    userAgent: meta.userAgent ?? null,
    metadata: { status: nextStatus },
  });

  return updated;
}

export async function configureTelegramWebhook(
  actor: AuthPrincipal,
  actionType: "REGISTER" | "REMOVE",
  meta: { ipAddress?: string | null; userAgent?: string | null },
) {
  assertPermission(actor, PERMISSIONS.TELEGRAM_WEBHOOK_MANAGE);
  const keyring = requireKeyring();
  const config = await getOrCreateBotConfigRow();
  if (!config.encryptedBotToken) throw new ValidationError("Configure a Bot Token first.");

  const botToken = decryptSecretWithKeyring(config.encryptedBotToken, keyring);
  const prisma = getPrismaClient();

  if (actionType === "REMOVE") {
    const res = await deleteTelegramWebhook(botToken, config.apiBaseUrl);
    if (!res.ok) throw new ValidationError(res.safeErrorMessage ?? "Failed to remove webhook.");
    await prisma.telegramBotConfig.update({
      where: { id: config.id },
      data: { webhookUrl: null },
    });
  } else {
    const env = getServerEnv();
    const webhookUrl = `${env.APP_URL.replace(/\/$/, "")}/api/webhooks/telegram`;
    let secret = config.encryptedWebhookSecret
      ? decryptSecretWithKeyring(config.encryptedWebhookSecret, keyring)
      : crypto.randomBytes(24).toString("hex");

    const encSec = encryptSecretWithKeyring(secret, keyring);
    const res = await setTelegramWebhook(botToken, webhookUrl, secret, config.apiBaseUrl);
    secret = "";
    if (!res.ok) throw new ValidationError(res.safeErrorMessage ?? "Failed to register webhook.");

    await prisma.telegramBotConfig.update({
      where: { id: config.id },
      data: {
        webhookUrl,
        encryptedWebhookSecret: encSec.ciphertext,
        webhookSecretKeyVersion: encSec.keyVersion,
        maskedWebhookHint: encSec.maskedHint,
      },
    });
  }

  await recordAuditEvent({
    actorUserId: actor.userId,
    action: actionType === "REGISTER" ? "TELEGRAM_WEBHOOK_REGISTERED" : "TELEGRAM_WEBHOOK_REMOVED",
    targetType: "TelegramBotConfig",
    targetId: config.id,
    result: AuditResult.SUCCESS,
    ipAddress: meta.ipAddress ?? null,
    userAgent: meta.userAgent ?? null,
  });
}

export async function registerTelegramDestination(
  actor: AuthPrincipal,
  input: {
    telegramChatId: string;
    title: string;
    chatType: TelegramChatType;
    username?: string;
    isVerified: boolean;
  },
  meta: { ipAddress?: string | null; userAgent?: string | null },
) {
  assertPermission(actor, PERMISSIONS.TELEGRAM_DESTINATIONS_MANAGE);

  let chatIdBigInt: bigint;
  try {
    chatIdBigInt = BigInt(input.telegramChatId.trim());
  } catch {
    throw new ValidationError(
      "Telegram Chat ID must be a valid numeric integer (e.g. -1001234567890).",
    );
  }

  const prisma = getPrismaClient();
  const created = await prisma.telegramDestination.upsert({
    where: { telegramChatId: chatIdBigInt },
    create: {
      telegramChatId: chatIdBigInt,
      title: input.title.trim(),
      chatType: input.chatType,
      username: input.username?.trim().replace(/^@/, "") || null,
      isVerified: input.isVerified,
      isEnabled: true,
      registeredById: actor.userId,
    },
    update: {
      title: input.title.trim(),
      chatType: input.chatType,
      username: input.username?.trim().replace(/^@/, "") || null,
      isVerified: input.isVerified,
    },
  });

  await recordAuditEvent({
    actorUserId: actor.userId,
    action: "TELEGRAM_DESTINATION_SAVED",
    targetType: "TelegramDestination",
    targetId: created.id,
    result: AuditResult.SUCCESS,
    ipAddress: meta.ipAddress ?? null,
    userAgent: meta.userAgent ?? null,
    metadata: { chatType: created.chatType, isVerified: created.isVerified },
  });

  return created;
}

export async function sendAdminTestMessage(
  actor: AuthPrincipal,
  input: { destinationId: string; message: string },
  meta: { ipAddress?: string | null; userAgent?: string | null },
) {
  assertPermission(actor, PERMISSIONS.TELEGRAM_TEST_SEND);

  const keyring = requireKeyring();
  const prisma = getPrismaClient();
  const [config, dest] = await Promise.all([
    getOrCreateBotConfigRow(),
    prisma.telegramDestination.findUnique({ where: { id: input.destinationId } }),
  ]);

  if (!config.encryptedBotToken) throw new ValidationError("Telegram Bot Token is not configured.");
  if (!dest || !dest.isVerified || !dest.isEnabled) {
    throw new ValidationError("Select an enabled and verified Telegram destination.");
  }

  const botToken = decryptSecretWithKeyring(config.encryptedBotToken, keyring);
  const safeHtml = escapeTelegramHtml(input.message.trim());
  const apiRes = await sendTelegramMessage(
    botToken,
    dest.telegramChatId,
    safeHtml,
    config.apiBaseUrl,
  );

  await prisma.telegramDelivery.create({
    data: {
      idempotencyKey: `admin-test:${crypto.randomUUID()}`,
      category: "GENERAL_ANNOUNCEMENT",
      recipientUserId: actor.userId,
      destinationChatId: dest.telegramChatId,
      contentSnapshot: safeHtml,
      status: apiRes.ok ? "SENT" : "FAILED",
      attemptCount: 1,
      maxAttempts: 1,
      lastAttemptAt: new Date(),
      completedAt: new Date(),
      telegramMessageId: apiRes.result?.message_id ? BigInt(apiRes.result.message_id) : null,
      errorCategory: apiRes.errorCategory,
      safeErrorMessage: apiRes.safeErrorMessage ?? null,
    },
  });

  await recordAuditEvent({
    actorUserId: actor.userId,
    action: "TELEGRAM_TEST_MESSAGE_SENT",
    targetType: "TelegramDestination",
    targetId: dest.id,
    result: apiRes.ok ? AuditResult.SUCCESS : AuditResult.FAILURE,
    ipAddress: meta.ipAddress ?? null,
    userAgent: meta.userAgent ?? null,
    metadata: { httpStatus: apiRes.httpStatus, errorCategory: apiRes.errorCategory },
  });

  if (!apiRes.ok) {
    throw new ValidationError(
      apiRes.safeErrorMessage ?? "Telegram API did not confirm message delivery.",
    );
  }
}

export async function generateMemberTelegramLinkCode(actor: AuthPrincipal) {
  const prisma = getPrismaClient();
  const recentCount = await prisma.telegramLinkCode.count({
    where: { userId: actor.userId, createdAt: { gte: new Date(Date.now() - 15 * 60_000) } },
  });
  if (recentCount >= 5) {
    throw new ConflictError("Too many linking codes generated recently. Please wait 15 minutes.");
  }

  const rawCode = `ROBO-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;
  const codeHash = crypto.createHash("sha256").update(rawCode).digest("hex");
  const expiresAt = new Date(Date.now() + 15 * 60_000);

  await prisma.telegramLinkCode.create({
    data: { userId: actor.userId, codeHash, expiresAt },
  });

  return { rawCode, expiresAt };
}

export async function unlinkMemberTelegram(
  actor: AuthPrincipal,
  targetUserId: string,
  meta: { ipAddress?: string | null; userAgent?: string | null },
) {
  if (actor.userId !== targetUserId) {
    assertPermission(actor, PERMISSIONS.TELEGRAM_DESTINATIONS_MANAGE);
  }
  const prisma = getPrismaClient();
  await prisma.telegramMemberLink.deleteMany({ where: { userId: targetUserId } });

  await recordAuditEvent({
    actorUserId: actor.userId,
    action: "TELEGRAM_MEMBER_UNLINKED",
    targetType: "User",
    targetId: targetUserId,
    result: AuditResult.SUCCESS,
    ipAddress: meta.ipAddress ?? null,
    userAgent: meta.userAgent ?? null,
  });
}

export async function handleIncomingTelegramWebhook(
  secretHeader: string | null,
  payload: unknown,
): Promise<{ status: number; ok: boolean }> {
  const keyring = loadKeyringFromEnv();
  if (!secretHeader || !keyring) {
    return { status: 401, ok: false };
  }

  const prisma = getPrismaClient();
  const config = await prisma.telegramBotConfig.findUnique({ where: { singletonKey: "DEFAULT" } });
  if (!config?.encryptedWebhookSecret) {
    return { status: 401, ok: false };
  }

  let expectedSecret: string;
  try {
    expectedSecret = decryptSecretWithKeyring(config.encryptedWebhookSecret, keyring);
  } catch {
    return { status: 401, ok: false };
  }

  if (!constantTimeTokenEqual(secretHeader, expectedSecret)) {
    return { status: 401, ok: false };
  }

  const update = payload as {
    update_id?: number;
    message?: {
      text?: string;
      from?: { id?: number; username?: string };
      chat?: { id?: number; type?: string };
    };
  };

  if (typeof update?.update_id !== "number") {
    return { status: 400, ok: false };
  }

  // Deduplicate incoming update_id strictly
  const updateIdBigInt = BigInt(update.update_id);
  const dup = await prisma.telegramProcessedUpdate.findUnique({
    where: { updateId: updateIdBigInt },
  });
  if (dup) return { status: 200, ok: true };

  await prisma.$transaction(async (tx) => {
    await tx.telegramProcessedUpdate.create({
      data: { updateId: updateIdBigInt, updateType: update.message ? "message" : "other" },
    });
    await tx.telegramBotConfig.update({
      where: { id: config.id },
      data: { lastWebhookUpdateAt: new Date() },
    });
  });

  // Handle single-use member linking code: `/start ROBO-XXXXXXXX` or `/link ROBO-XXXXXXXX`
  const text = update.message?.text?.trim() ?? "";
  const match = text.match(/^\/(?:start|link)\s+(ROBO-[A-F0-9]{8})$/i);
  if (match && update.message?.from?.id && update.message?.chat?.id) {
    const codeHash = crypto.createHash("sha256").update(match[1]!.toUpperCase()).digest("hex");
    const codeRow = await prisma.telegramLinkCode.findUnique({ where: { codeHash } });

    if (codeRow && !codeRow.usedAt && codeRow.expiresAt > new Date()) {
      const tgUserId = BigInt(update.message.from.id);
      const tgChatId = BigInt(update.message.chat.id);

      await prisma.$transaction(async (tx) => {
        await tx.telegramLinkCode.update({
          where: { id: codeRow.id },
          data: { usedAt: new Date() },
        });
        await tx.telegramMemberLink.upsert({
          where: { userId: codeRow.userId },
          create: {
            userId: codeRow.userId,
            telegramUserId: tgUserId,
            telegramChatId: tgChatId,
            telegramUsernameSnapshot: update.message?.from?.username ?? null,
          },
          update: {
            telegramUserId: tgUserId,
            telegramChatId: tgChatId,
            telegramUsernameSnapshot: update.message?.from?.username ?? null,
            unlinkedAt: null,
          },
        });
      });

      await recordAuditEvent({
        actorUserId: codeRow.userId,
        action: "TELEGRAM_MEMBER_LINKED",
        targetType: "User",
        targetId: codeRow.userId,
        result: AuditResult.SUCCESS,
      });
    }
  }

  return { status: 200, ok: true };
}

export async function saveMessageTemplate(
  actor: AuthPrincipal,
  input: {
    slug: string;
    name: string;
    category: NotificationCategory;
    bodyEn: string;
    bodyAr: string;
  },
  meta: { ipAddress?: string | null; userAgent?: string | null },
) {
  assertPermission(actor, PERMISSIONS.TELEGRAM_TEMPLATES_MANAGE);

  const checkEn = validateTemplateVariables(input.bodyEn, SUPPORTED_TEMPLATE_VARIABLES);
  const checkAr = validateTemplateVariables(input.bodyAr, SUPPORTED_TEMPLATE_VARIABLES);
  if (!checkEn.valid || !checkAr.valid) {
    const bad = [...checkEn.unsupported, ...checkAr.unsupported].join(", ");
    throw new ValidationError(`Unsupported template variables: ${bad}`);
  }

  const prisma = getPrismaClient();
  const saved = await prisma.messageTemplate.upsert({
    where: { slug: input.slug.trim() },
    create: {
      slug: input.slug.trim(),
      name: input.name.trim(),
      category: input.category,
      bodyEn: input.bodyEn.trim(),
      bodyAr: input.bodyAr.trim(),
      allowedVariables: [...SUPPORTED_TEMPLATE_VARIABLES],
      updatedById: actor.userId,
    },
    update: {
      name: input.name.trim(),
      category: input.category,
      bodyEn: input.bodyEn.trim(),
      bodyAr: input.bodyAr.trim(),
      version: { increment: 1 },
      updatedById: actor.userId,
    },
  });

  await recordAuditEvent({
    actorUserId: actor.userId,
    action: "TELEGRAM_TEMPLATE_SAVED",
    targetType: "MessageTemplate",
    targetId: saved.id,
    result: AuditResult.SUCCESS,
    ipAddress: meta.ipAddress ?? null,
    userAgent: meta.userAgent ?? null,
  });

  return saved;
}

export async function createAnnouncement(
  actor: AuthPrincipal,
  input: {
    slug: string;
    titleEn: string;
    titleAr: string;
    bodyEn: string;
    bodyAr: string;
    audience: AnnouncementAudience;
    isPublic: boolean;
    telegramDestinationId?: string;
  },
  meta: { ipAddress?: string | null; userAgent?: string | null },
) {
  assertPermission(actor, PERMISSIONS.ANNOUNCEMENTS_CREATE);
  const prisma = getPrismaClient();
  const created = await prisma.announcement.create({
    data: {
      slug: input.slug.trim(),
      titleEn: input.titleEn.trim(),
      titleAr: input.titleAr.trim(),
      bodyEn: input.bodyEn.trim(),
      bodyAr: input.bodyAr.trim(),
      audience: input.audience,
      isPublic: input.isPublic,
      telegramDestinationId: input.telegramDestinationId || null,
      status: "DRAFT",
      createdById: actor.userId,
    },
  });

  await recordAuditEvent({
    actorUserId: actor.userId,
    action: "ANNOUNCEMENT_CREATED",
    targetType: "Announcement",
    targetId: created.id,
    result: AuditResult.SUCCESS,
    ipAddress: meta.ipAddress ?? null,
    userAgent: meta.userAgent ?? null,
  });

  return created;
}

export async function publishAnnouncement(
  actor: AuthPrincipal,
  input: { announcementId: string; status: AnnouncementStatus; dispatchToTelegram: boolean },
  meta: { ipAddress?: string | null; userAgent?: string | null },
) {
  const prisma = getPrismaClient();
  const ann = await prisma.announcement.findUnique({ where: { id: input.announcementId } });
  if (!ann) throw new NotFoundError("Announcement not found.");

  if (!ann.isPublic && ann.audience === "COMMITTEE") {
    assertPermission(actor, PERMISSIONS.ANNOUNCEMENTS_PUBLISH_COMMITTEE);
  } else {
    assertPermission(actor, PERMISSIONS.ANNOUNCEMENTS_PUBLISH_GLOBAL);
  }

  const now = new Date();
  let dispatched = false;

  if (
    input.status === "PUBLISHED" &&
    input.dispatchToTelegram &&
    ann.telegramDestinationId &&
    !ann.telegramDispatchedAt
  ) {
    const dest = await prisma.telegramDestination.findUnique({
      where: { id: ann.telegramDestinationId },
    });
    if (dest && dest.isEnabled && dest.isVerified) {
      const html = `<b>${escapeTelegramHtml(ann.titleEn)}</b>\n${escapeTelegramHtml(ann.bodyEn)}\n\n<b>${escapeTelegramHtml(ann.titleAr)}</b>\n${escapeTelegramHtml(ann.bodyAr)}`;
      await enqueueTelegramDelivery({
        idempotencyKey: `announcement:${ann.id}:dest:${dest.id}`,
        category: "GENERAL_ANNOUNCEMENT",
        destinationChatId: dest.telegramChatId,
        announcementId: ann.id,
        contentSnapshot: html,
      });
      dispatched = true;
      // Best-effort immediate optimization (DB outbox remains authoritative)
      try {
        after(() => processTelegramOutboxBatch(10));
      } catch {
        // Outside request context (e.g., tests); Cron sweeper handles dispatch
      }
    }
  }

  const updated = await prisma.announcement.update({
    where: { id: ann.id },
    data: {
      status: input.status,
      ...(input.status === "PUBLISHED"
        ? { publishedAt: ann.publishedAt ?? now, publishedById: actor.userId }
        : {}),
      ...(dispatched ? { telegramDispatchedAt: now } : {}),
    },
  });

  await recordAuditEvent({
    actorUserId: actor.userId,
    action: "ANNOUNCEMENT_STATUS_UPDATED",
    targetType: "Announcement",
    targetId: ann.id,
    result: AuditResult.SUCCESS,
    ipAddress: meta.ipAddress ?? null,
    userAgent: meta.userAgent ?? null,
    metadata: { status: updated.status, dispatchedToTelegram: dispatched },
  });

  return updated;
}

/**
 * Phase 4 + Phase 12 §16 Integration:
 * Approves a pending password recovery request and privately delivers the single-use 30-min link
 * to the user's verified Telegram account. The raw token is NEVER persisted in DB or delivery logs.
 */
export async function deliverRecoveryLinkViaTelegram(
  actor: AuthPrincipal,
  requestId: string,
  locale: "en" | "ar",
  meta: { ipAddress?: string | null; userAgent?: string | null },
) {
  assertPermission(actor, PERMISSIONS.SYSTEM_USERS_MANAGE);
  const prisma = getPrismaClient();
  const req = await prisma.passwordResetRequest.findUnique({ where: { id: requestId } });
  if (!req) throw new NotFoundError("Password reset request not found.");

  const link = await prisma.telegramMemberLink.findFirst({
    where: { userId: req.userId, unlinkedAt: null },
  });
  if (!link) {
    throw new ValidationError("This user does not have a verified linked Telegram account.");
  }

  const keyring = requireKeyring();
  const config = await getOrCreateBotConfigRow();
  if (!config.encryptedBotToken) throw new ValidationError("Telegram Bot is not configured.");

  const { rawToken } = await approvePasswordResetRequest(actor, requestId, meta);
  const env = getServerEnv();
  const resetUrl = `${env.APP_URL.replace(/\/$/, "")}/${locale}/reset-password?token=${encodeURIComponent(rawToken)}`;
  const botToken = decryptSecretWithKeyring(config.encryptedBotToken, keyring);

  const msg =
    locale === "ar"
      ? `رابط إعادة تعيين كلمة المرور الخاص بك في ROBO (صالح لمدة 30 دقيقة ولمرة واحدة فقط):\n${escapeTelegramHtml(resetUrl)}`
      : `Your single-use ROBO password reset link (expires in 30 minutes):\n${escapeTelegramHtml(resetUrl)}`;

  const apiRes = await sendTelegramMessage(botToken, link.telegramChatId, msg, config.apiBaseUrl);

  // Store strictly redacted snapshot — raw token never touches delivery logs!
  await prisma.telegramDelivery.create({
    data: {
      idempotencyKey: `recovery:${requestId}:${crypto.randomUUID()}`,
      category: "ACCOUNT_SECURITY",
      recipientUserId: req.userId,
      destinationChatId: link.telegramChatId,
      contentSnapshot: "[REDACTED_SINGLE_USE_RECOVERY_LINK]",
      status: apiRes.ok ? "SENT" : "FAILED",
      attemptCount: 1,
      maxAttempts: 1,
      lastAttemptAt: new Date(),
      completedAt: new Date(),
      errorCategory: apiRes.errorCategory,
      safeErrorMessage: apiRes.safeErrorMessage ?? null,
    },
  });

  if (!apiRes.ok) {
    throw new ValidationError(
      apiRes.safeErrorMessage ?? "Failed to deliver private recovery link via Telegram.",
    );
  }
}

export async function retryTelegramDelivery(
  actor: AuthPrincipal,
  deliveryId: string,
  meta: { ipAddress?: string | null; userAgent?: string | null },
) {
  assertPermission(actor, PERMISSIONS.TELEGRAM_DELIVERIES_MANAGE);
  const prisma = getPrismaClient();
  const row = await prisma.telegramDelivery.findUnique({ where: { id: deliveryId } });
  if (!row) throw new NotFoundError("Delivery record not found.");

  await prisma.telegramDelivery.update({
    where: { id: row.id },
    data: { status: "QUEUED", nextRetryAt: new Date(), maxAttempts: row.attemptCount + 2 },
  });

  await recordAuditEvent({
    actorUserId: actor.userId,
    action: "TELEGRAM_DELIVERY_MANUAL_RETRY",
    targetType: "TelegramDelivery",
    targetId: row.id,
    result: AuditResult.SUCCESS,
    ipAddress: meta.ipAddress ?? null,
    userAgent: meta.userAgent ?? null,
  });

  await processTelegramOutboxBatch(5);
}

export async function updateMemberNotificationPreference(
  actor: AuthPrincipal,
  category: NotificationCategory,
  enabled: boolean,
) {
  if (category === "ACCOUNT_SECURITY" && !enabled) {
    throw new ValidationError("Account & security notifications cannot be disabled.");
  }
  const prisma = getPrismaClient();
  return prisma.memberNotificationPreference.upsert({
    where: { userId_category: { userId: actor.userId, category } },
    create: { userId: actor.userId, category, enabled },
    update: { enabled },
  });
}

export async function getAdminTelegramDashboardData(actor: AuthPrincipal) {
  assertPermission(actor, PERMISSIONS.TELEGRAM_CONFIG_VIEW);

  const prisma = getPrismaClient();
  const [config, destinations, templates, deliveries, linkedCount] = await Promise.all([
    getOrCreateBotConfigRow(),
    prisma.telegramDestination.findMany({ orderBy: { createdAt: "desc" } }),
    prisma.messageTemplate.findMany({ orderBy: { updatedAt: "desc" } }),
    prisma.telegramDelivery.findMany({ orderBy: { createdAt: "desc" }, take: 50 }),
    prisma.telegramMemberLink.count({ where: { unlinkedAt: null } }),
  ]);

  const keyring = loadKeyringFromEnv();

  return {
    encryptionReady: keyring !== null,
    activeKeyVersion: keyring?.activeVersion ?? null,
    // NEVER return encryptedBotToken or encryptedWebhookSecret to presentation layer!
    configSummary: {
      id: config.id,
      hasBotToken: Boolean(config.encryptedBotToken),
      botTokenKeyVersion: config.botTokenKeyVersion,
      maskedTokenHint: config.maskedTokenHint,
      botUsername: config.botUsername,
      botDisplayName: config.botDisplayName,
      integrationEnabled: config.integrationEnabled,
      webhookUrl: config.webhookUrl,
      hasWebhookSecret: Boolean(config.encryptedWebhookSecret),
      maskedWebhookHint: config.maskedWebhookHint,
      connectionStatus: config.connectionStatus,
      lastHealthCheckAt: config.lastHealthCheckAt,
      lastHealthError: config.lastHealthError,
      lastWebhookUpdateAt: config.lastWebhookUpdateAt,
    },
    stats: {
      destinations: destinations.length,
      linkedMembers: linkedCount,
      sentDeliveries: deliveries.filter((d) => d.status === "SENT").length,
      failedDeliveries: deliveries.filter((d) => d.status === "FAILED").length,
      queuedDeliveries: deliveries.filter((d) => d.status === "QUEUED").length,
    },
    destinations,
    templates,
    deliveries,
  };
}

export async function getAdminAnnouncementsData(actor: AuthPrincipal) {
  assertPermission(actor, PERMISSIONS.ANNOUNCEMENTS_VIEW);
  const prisma = getPrismaClient();
  const [announcements, destinations] = await Promise.all([
    prisma.announcement.findMany({ orderBy: { createdAt: "desc" }, take: 50 }),
    prisma.telegramDestination.findMany({
      where: { isEnabled: true, isVerified: true },
      orderBy: { title: "asc" },
    }),
  ]);
  return { announcements, destinations };
}

export async function getMemberTelegramWorkspaceData(actor: AuthPrincipal) {
  const prisma = getPrismaClient();
  const [link, preferences, config] = await Promise.all([
    prisma.telegramMemberLink.findFirst({ where: { userId: actor.userId, unlinkedAt: null } }),
    prisma.memberNotificationPreference.findMany({ where: { userId: actor.userId } }),
    prisma.telegramBotConfig.findUnique({
      where: { singletonKey: "DEFAULT" },
      select: { botUsername: true, integrationEnabled: true },
    }),
  ]);
  return { link, preferences, botUsername: config?.botUsername ?? null };
}

export async function getPublicPublishedAnnouncementsFromDb() {
  try {
    const prisma = getPrismaClient();
    return await prisma.announcement.findMany({
      where: { status: "PUBLISHED", isPublic: true },
      orderBy: { publishedAt: "desc" },
      take: 6,
      select: {
        id: true,
        slug: true,
        titleEn: true,
        titleAr: true,
        bodyEn: true,
        bodyAr: true,
        publishedAt: true,
      },
    });
  } catch {
    return [];
  }
}

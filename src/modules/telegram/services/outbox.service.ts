import "server-only";
import { type NotificationCategory } from "@/generated/prisma/client";
import { getPrismaClient } from "@/lib/prisma";
import { sendTelegramMessage } from "./bot-api.client";
import { getActiveTelegramBotRuntimeConfig } from "./telegram-config.service";
import { computeRetryDelayMs } from "./template-engine";

export interface EnqueueDeliveryInput {
  idempotencyKey: string;
  category: NotificationCategory;
  recipientUserId?: string | null;
  destinationChatId: bigint;
  templateId?: string | null;
  templateKey?: string | null;
  eventKey?: string | null;
  titleSnapshot?: string | null;
  announcementId?: string | null;
  broadcastRecipientId?: string | null;
  contentSnapshot: string;
  actionLabel?: string | null;
  actionUrl?: string | null;
  maxAttempts?: number;
}

/**
 * Durable PostgreSQL Outbox insert with strict idempotency.
 */
export async function enqueueTelegramDelivery(input: EnqueueDeliveryInput) {
  const prisma = getPrismaClient();
  const existing = await prisma.telegramDelivery.findUnique({
    where: { idempotencyKey: input.idempotencyKey },
  });
  if (existing) return existing;

  return prisma.telegramDelivery.create({
    data: {
      idempotencyKey: input.idempotencyKey,
      category: input.category,
      recipientUserId: input.recipientUserId ?? null,
      destinationChatId: input.destinationChatId,
      templateId: input.templateId ?? null,
      templateKey: input.templateKey ?? null,
      eventKey: input.eventKey ?? null,
      titleSnapshot: input.titleSnapshot ?? null,
      announcementId: input.announcementId ?? null,
      broadcastRecipientId: input.broadcastRecipientId ?? null,
      contentSnapshot: input.contentSnapshot,
      actionLabel: input.actionLabel ?? null,
      actionUrl: input.actionUrl ?? null,
      status: "QUEUED",
      maxAttempts: input.maxAttempts ?? 5,
      nextRetryAt: new Date(),
    },
  });
}

async function resolveActiveBotCredentials(): Promise<{
  botToken: string;
  apiBaseUrl: string;
} | null> {
  const runtime = await getActiveTelegramBotRuntimeConfig({ requireEnabled: true });
  if (!runtime) return null;
  return { botToken: runtime.botToken, apiBaseUrl: runtime.apiBaseUrl };
}

/**
 * Shared Vercel-compatible outbox dispatcher used by BOTH immediate `after()` optimization
 * AND the `CRON_SECRET`-protected `/api/internal/telegram/dispatch` retry sweeper.
 * Uses `FOR UPDATE SKIP LOCKED` + processing lease recovery so concurrent invocations
 * never process or double-send the same delivery.
 */
export async function processTelegramOutboxBatch(batchSize = 15): Promise<{
  claimed: number;
  sent: number;
  retried: number;
  failed: number;
}> {
  const creds = await resolveActiveBotCredentials();
  if (!creds) {
    return { claimed: 0, sent: 0, retried: 0, failed: 0 };
  }

  const prisma = getPrismaClient();
  const safeLimit = Math.min(25, Math.max(1, batchSize));

  const claimedRows = await prisma.$queryRaw<Array<{ id: string }>>`
    UPDATE "telegram_deliveries"
    SET
      "status" = 'PROCESSING',
      "processing_lease_at" = NOW(),
      "attempt_count" = "attempt_count" + 1,
      "last_attempt_at" = NOW()
    WHERE "id" IN (
      SELECT "id"
      FROM "telegram_deliveries"
      WHERE
        ("status" = 'QUEUED' AND "next_retry_at" <= NOW())
        OR ("status" = 'PROCESSING' AND "processing_lease_at" < NOW() - INTERVAL '3 minutes')
      ORDER BY "next_retry_at" ASC
      LIMIT ${safeLimit}
      FOR UPDATE SKIP LOCKED
    )
    RETURNING "id"
  `;

  if (claimedRows.length === 0) {
    return { claimed: 0, sent: 0, retried: 0, failed: 0 };
  }

  const ids = claimedRows.map((r) => r.id);
  const deliveries = await prisma.telegramDelivery.findMany({
    where: { id: { in: ids } },
  });

  let sent = 0;
  let retried = 0;
  let failed = 0;
  const touchedBroadcastIds = new Set<string>();

  for (const item of deliveries) {
    const inlineButton =
      item.actionLabel && item.actionUrl && /^https:\/\//i.test(item.actionUrl)
        ? { text: item.actionLabel, url: item.actionUrl }
        : null;

    const res = await sendTelegramMessage(
      creds.botToken,
      item.destinationChatId,
      item.contentSnapshot,
      creds.apiBaseUrl,
      inlineButton,
    );

    const now = new Date();
    if (res.ok) {
      await prisma.telegramDelivery.update({
        where: { id: item.id },
        data: {
          status: "SENT",
          telegramMessageId: res.result?.message_id ? BigInt(res.result.message_id) : null,
          errorCategory: "NONE",
          safeErrorMessage: null,
          processingLeaseAt: null,
          completedAt: now,
        },
      });
      if (item.broadcastRecipientId) {
        const updated = await prisma.notificationBroadcastRecipient.update({
          where: { id: item.broadcastRecipientId },
          data: {
            telegramStatus: "SENT",
            telegramSentAt: now,
            lastTelegramAttemptAt: now,
            telegramAttemptCount: item.attemptCount,
            safeFailureCode: null,
          },
          select: { broadcastId: true },
        });
        touchedBroadcastIds.add(updated.broadcastId);
      }
      sent += 1;
    } else if (res.retryable && item.attemptCount < item.maxAttempts) {
      const delayMs = computeRetryDelayMs(item.attemptCount, res.retryAfterSeconds);
      await prisma.telegramDelivery.update({
        where: { id: item.id },
        data: {
          status: "QUEUED",
          nextRetryAt: new Date(Date.now() + delayMs),
          errorCategory: res.errorCategory,
          safeErrorMessage: res.safeErrorMessage ?? "Transient delivery error.",
          processingLeaseAt: null,
        },
      });
      if (item.broadcastRecipientId) {
        const updated = await prisma.notificationBroadcastRecipient.update({
          where: { id: item.broadcastRecipientId },
          data: {
            telegramStatus: "QUEUED",
            lastTelegramAttemptAt: now,
            telegramAttemptCount: item.attemptCount,
            safeFailureCode: res.errorCategory,
          },
          select: { broadcastId: true },
        });
        touchedBroadcastIds.add(updated.broadcastId);
      }
      retried += 1;
    } else {
      await prisma.telegramDelivery.update({
        where: { id: item.id },
        data: {
          status: "FAILED",
          errorCategory: res.errorCategory,
          safeErrorMessage: res.safeErrorMessage ?? "Permanent delivery failure.",
          processingLeaseAt: null,
          completedAt: now,
        },
      });
      if (item.broadcastRecipientId) {
        const updated = await prisma.notificationBroadcastRecipient.update({
          where: { id: item.broadcastRecipientId },
          data: {
            telegramStatus: res.errorCategory === "BOT_BLOCKED" ? "BLOCKED_BY_TELEGRAM" : "FAILED",
            lastTelegramAttemptAt: now,
            telegramAttemptCount: item.attemptCount,
            safeFailureCode: res.errorCategory,
          },
          select: { broadcastId: true },
        });
        touchedBroadcastIds.add(updated.broadcastId);
      }
      failed += 1;
    }
  }

  for (const broadcastId of touchedBroadcastIds) {
    const grouped = await prisma.notificationBroadcastRecipient.groupBy({
      by: ["telegramStatus"],
      where: { broadcastId },
      _count: { _all: true },
    });
    const counts = new Map(grouped.map((g) => [g.telegramStatus, g._count._all]));
    const tgSent = counts.get("SENT") ?? 0;
    const tgFailed = (counts.get("FAILED") ?? 0) + (counts.get("BLOCKED_BY_TELEGRAM") ?? 0);
    const tgSkipped =
      (counts.get("SKIPPED_NOT_LINKED") ?? 0) + (counts.get("SKIPPED_DISABLED") ?? 0);
    const tgRemaining = (counts.get("QUEUED") ?? 0) + (counts.get("PENDING") ?? 0);

    const nextStatus =
      tgRemaining > 0
        ? "SENDING"
        : tgFailed === 0
          ? "COMPLETED"
          : tgSent > 0
            ? "PARTIALLY_FAILED"
            : "PARTIALLY_FAILED";

    await prisma.notificationBroadcast.update({
      where: { id: broadcastId },
      data: {
        telegramSentCount: tgSent,
        telegramFailedCount: tgFailed,
        telegramSkippedCount: tgSkipped,
        status: nextStatus,
        ...(tgRemaining === 0 ? { completedAt: new Date() } : {}),
      },
    });
  }

  return { claimed: deliveries.length, sent, retried, failed };
}

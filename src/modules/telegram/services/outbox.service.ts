import "server-only";
import { type NotificationCategory } from "@/generated/prisma/client";
import { decryptSecretWithKeyring, loadKeyringFromEnv } from "@/lib/crypto/secret-box";
import { getPrismaClient } from "@/lib/prisma";
import { sendTelegramMessage } from "./bot-api.client";
import { computeRetryDelayMs } from "./template-engine";

export interface EnqueueDeliveryInput {
  idempotencyKey: string;
  category: NotificationCategory;
  recipientUserId?: string | null;
  destinationChatId: bigint;
  templateId?: string | null;
  announcementId?: string | null;
  contentSnapshot: string;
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
      announcementId: input.announcementId ?? null,
      contentSnapshot: input.contentSnapshot,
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
  const prisma = getPrismaClient();
  const config = await prisma.telegramBotConfig.findUnique({
    where: { singletonKey: "DEFAULT" },
  });
  if (!config || !config.integrationEnabled || !config.encryptedBotToken) {
    return null;
  }
  const keyring = loadKeyringFromEnv();
  if (!keyring) return null;

  try {
    const botToken = decryptSecretWithKeyring(config.encryptedBotToken, keyring);
    return { botToken, apiBaseUrl: config.apiBaseUrl };
  } catch {
    return null;
  }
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

  for (const item of deliveries) {
    const res = await sendTelegramMessage(
      creds.botToken,
      item.destinationChatId,
      item.contentSnapshot,
      creds.apiBaseUrl,
    );

    if (res.ok) {
      await prisma.telegramDelivery.update({
        where: { id: item.id },
        data: {
          status: "SENT",
          telegramMessageId: res.result?.message_id ? BigInt(res.result.message_id) : null,
          errorCategory: "NONE",
          safeErrorMessage: null,
          processingLeaseAt: null,
          completedAt: new Date(),
        },
      });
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
      retried += 1;
    } else {
      await prisma.telegramDelivery.update({
        where: { id: item.id },
        data: {
          status: "FAILED",
          errorCategory: res.errorCategory,
          safeErrorMessage: res.safeErrorMessage ?? "Permanent delivery failure.",
          processingLeaseAt: null,
          completedAt: new Date(),
        },
      });
      failed += 1;
    }
  }

  return { claimed: deliveries.length, sent, retried, failed };
}

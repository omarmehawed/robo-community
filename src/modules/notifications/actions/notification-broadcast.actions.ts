"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { NotificationAudienceType } from "@/generated/prisma/client";
import { DEFAULT_LOCALE, isSupportedLocale, type Locale } from "@/i18n";
import { AppError } from "@/lib/errors";
import { getCurrentAuthContext } from "@/modules/auth-server";
import {
  createAndQueueBroadcast,
  retryFailedTelegramDeliveries,
} from "../services/notification-broadcast.service";

async function getMeta() {
  const h = await headers();
  const forwarded = h.get("x-forwarded-for");
  return {
    ipAddress: forwarded ? (forwarded.split(",")[0]?.trim() ?? null) : h.get("x-real-ip"),
    userAgent: h.get("user-agent"),
  };
}

function normalizeLocale(raw: FormDataEntryValue | null): Locale {
  if (typeof raw === "string" && isSupportedLocale(raw)) return raw;
  return DEFAULT_LOCALE;
}

export interface BroadcastActionState {
  status: "idle" | "success" | "error";
  message?: string;
  broadcastId?: string;
  summary?: {
    totalRecipients: number;
    inAppCreatedCount: number;
    telegramQueuedCount: number;
    telegramSkippedCount: number;
  };
}

export async function sendNotificationBroadcastAction(
  _prev: BroadcastActionState,
  formData: FormData,
): Promise<BroadcastActionState> {
  const locale = normalizeLocale(formData.get("locale"));
  const authCtx = await getCurrentAuthContext();
  if (!authCtx) redirect(`/${locale}/login`);

  try {
    const rawAudience = String(formData.get("audienceType") ?? "ALL_ACTIVE_USERS");
    const audienceType =
      rawAudience === "ENTIRE_COMMITTEE"
        ? NotificationAudienceType.ENTIRE_COMMITTEE
        : rawAudience === "SELECTED_USERS"
          ? NotificationAudienceType.SELECTED_USERS
          : rawAudience === "SELECTED_COMMITTEE_MEMBERS"
            ? NotificationAudienceType.SELECTED_COMMITTEE_MEMBERS
            : NotificationAudienceType.ALL_ACTIVE_USERS;

    const committeeId = String(formData.get("committeeId") ?? "").trim() || null;
    const selectedUserIds = formData
      .getAll("selectedUserIds")
      .map((v) => String(v))
      .flatMap((v) => v.split(","))
      .map((v) => v.trim())
      .filter(Boolean);

    const result = await createAndQueueBroadcast(
      authCtx,
      {
        idempotencyKey: String(formData.get("idempotencyKey") ?? "").trim() || undefined,
        audienceType,
        committeeId,
        selectedUserIds,
        titleEn: String(formData.get("titleEn") ?? ""),
        titleAr: String(formData.get("titleAr") ?? ""),
        bodyEn: String(formData.get("bodyEn") ?? ""),
        bodyAr: String(formData.get("bodyAr") ?? ""),
        actionLabelEn: String(formData.get("actionLabelEn") ?? "").trim() || null,
        actionLabelAr: String(formData.get("actionLabelAr") ?? "").trim() || null,
        actionUrl: String(formData.get("actionUrl") ?? "").trim() || null,
        inAppEnabled: formData.get("inAppEnabled") !== "false",
        telegramEnabled: formData.get("telegramEnabled") === "true",
      },
      await getMeta(),
    );

    revalidatePath(`/${locale}/admin/notification-messages`);
    revalidatePath(`/${locale}/admin/telegram/notification-messages`);
    revalidatePath(`/${locale}/admin/telegram/deliveries`);
    revalidatePath(`/${locale}/admin/audit-logs`);

    return {
      status: "success",
      message: `Broadcast queued for ${result.totalRecipients} recipient(s).`,
      broadcastId: result.broadcastId,
      summary: {
        totalRecipients: result.totalRecipients,
        inAppCreatedCount: result.inAppCreatedCount,
        telegramQueuedCount: result.telegramQueuedCount,
        telegramSkippedCount: result.telegramSkippedCount,
      },
    };
  } catch (error) {
    return {
      status: "error",
      message: error instanceof AppError ? error.message : "Failed to send notification broadcast.",
    };
  }
}

export async function retryFailedBroadcastTelegramAction(
  _prev: BroadcastActionState,
  formData: FormData,
): Promise<BroadcastActionState> {
  const locale = normalizeLocale(formData.get("locale"));
  const authCtx = await getCurrentAuthContext();
  if (!authCtx) redirect(`/${locale}/login`);

  try {
    const broadcastId = String(formData.get("broadcastId") ?? "");
    const { requeuedCount } = await retryFailedTelegramDeliveries(
      authCtx,
      broadcastId,
      await getMeta(),
    );
    revalidatePath(`/${locale}/admin/notification-messages`);
    revalidatePath(`/${locale}/admin/notification-messages/${broadcastId}`);
    revalidatePath(`/${locale}/admin/telegram/notification-messages`);
    revalidatePath(`/${locale}/admin/telegram/notification-messages/${broadcastId}`);
    revalidatePath(`/${locale}/admin/telegram/deliveries`);
    return {
      status: "success",
      message:
        requeuedCount > 0
          ? `Re-queued ${requeuedCount} failed Telegram delivery(ies).`
          : "No eligible failed Telegram deliveries to retry.",
    };
  } catch (error) {
    return {
      status: "error",
      message: error instanceof AppError ? error.message : "Failed to retry Telegram deliveries.",
    };
  }
}

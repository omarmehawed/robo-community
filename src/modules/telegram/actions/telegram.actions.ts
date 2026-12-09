"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { DEFAULT_LOCALE, isSupportedLocale, type Locale } from "@/i18n";
import { AppError } from "@/lib/errors";
import { getCurrentAuthContext } from "@/modules/auth-server";
import {
  configureTelegramWebhook,
  createAnnouncement,
  generateMemberTelegramLinkCode,
  publishAnnouncement,
  registerTelegramDestination,
  retryTelegramDelivery,
  rotateStoredTelegramEncryption,
  saveMessageTemplate,
  saveTelegramCredentials,
  sendAdminTestMessage,
  testTelegramBotConnection,
  unlinkMemberTelegram,
  updateMemberNotificationPreference,
} from "../services/telegram.service";
import { disconnectTelegramBot } from "../services/telegram-config.service";

async function getMeta() {
  const h = await headers();
  const forwarded = h.get("x-forwarded-for");
  const proto = h.get("x-forwarded-proto") ?? "https";
  const host = h.get("x-forwarded-host") ?? h.get("host");
  return {
    ipAddress: forwarded ? (forwarded.split(",")[0]?.trim() ?? null) : h.get("x-real-ip"),
    userAgent: h.get("user-agent"),
    origin: host ? `${proto}://${host}` : null,
  };
}

function normalizeLocale(raw: FormDataEntryValue | null): Locale {
  if (typeof raw === "string" && isSupportedLocale(raw)) return raw;
  return DEFAULT_LOCALE;
}

export interface TelegramActionState {
  status: "idle" | "success" | "error";
  message?: string;
  linkCode?: string;
}

export async function saveTelegramCredentialsAction(
  _prev: TelegramActionState,
  formData: FormData,
): Promise<TelegramActionState> {
  const locale = normalizeLocale(formData.get("locale"));
  const authCtx = await getCurrentAuthContext();
  if (!authCtx) redirect(`/${locale}/login`);

  try {
    const summary = await saveTelegramCredentials(
      authCtx,
      {
        botToken: String(formData.get("botToken") ?? ""),
        botDisplayName: String(formData.get("botDisplayName") ?? ""),
        webhookSecret: String(formData.get("webhookSecret") ?? ""),
        integrationEnabled: formData.get("integrationEnabled") === "on",
      },
      await getMeta(),
    );
    revalidatePath(`/${locale}/admin/telegram`, "layout");
    return {
      status: "success",
      message: summary.botUsername
        ? `Connected & saved as @${summary.botUsername}.`
        : "Telegram configuration saved securely.",
    };
  } catch (error) {
    return {
      status: "error",
      message: error instanceof AppError ? error.message : "Failed to save Telegram credentials.",
    };
  }
}

export async function disconnectTelegramBotAction(
  _prev: TelegramActionState,
  formData: FormData,
): Promise<TelegramActionState> {
  const locale = normalizeLocale(formData.get("locale"));
  const authCtx = await getCurrentAuthContext();
  if (!authCtx) redirect(`/${locale}/login`);

  try {
    await disconnectTelegramBot(authCtx, await getMeta());
    revalidatePath(`/${locale}/admin/telegram`, "layout");
    return {
      status: "success",
      message: "Telegram bot disconnected. Templates, linked accounts, and logs were preserved.",
    };
  } catch (error) {
    return {
      status: "error",
      message: error instanceof AppError ? error.message : "Failed to disconnect Telegram bot.",
    };
  }
}

export async function rotateTelegramKeyAction(
  _prev: TelegramActionState,
  formData: FormData,
): Promise<TelegramActionState> {
  const locale = normalizeLocale(formData.get("locale"));
  const authCtx = await getCurrentAuthContext();
  if (!authCtx) redirect(`/${locale}/login`);

  try {
    await rotateStoredTelegramEncryption(authCtx, await getMeta());
    revalidatePath(`/${locale}/admin/telegram`);
    return { status: "success" };
  } catch (error) {
    return {
      status: "error",
      message: error instanceof AppError ? error.message : "Key rotation failed.",
    };
  }
}

export async function testTelegramConnectionAction(
  _prev: TelegramActionState,
  formData: FormData,
): Promise<TelegramActionState> {
  const locale = normalizeLocale(formData.get("locale"));
  const authCtx = await getCurrentAuthContext();
  if (!authCtx) redirect(`/${locale}/login`);

  try {
    await testTelegramBotConnection(authCtx, await getMeta());
    revalidatePath(`/${locale}/admin/telegram`);
    return { status: "success" };
  } catch (error) {
    return {
      status: "error",
      message: error instanceof AppError ? error.message : "Health check failed.",
    };
  }
}

export async function configureWebhookAction(
  _prev: TelegramActionState,
  formData: FormData,
): Promise<TelegramActionState> {
  const locale = normalizeLocale(formData.get("locale"));
  const authCtx = await getCurrentAuthContext();
  if (!authCtx) redirect(`/${locale}/login`);

  try {
    await configureTelegramWebhook(
      authCtx,
      String(formData.get("actionType") ?? "REGISTER") as "REGISTER" | "REMOVE",
      await getMeta(),
    );
    revalidatePath(`/${locale}/admin/telegram`);
    return { status: "success" };
  } catch (error) {
    return {
      status: "error",
      message: error instanceof AppError ? error.message : "Webhook action failed.",
    };
  }
}

export async function registerDestinationAction(
  _prev: TelegramActionState,
  formData: FormData,
): Promise<TelegramActionState> {
  const locale = normalizeLocale(formData.get("locale"));
  const authCtx = await getCurrentAuthContext();
  if (!authCtx) redirect(`/${locale}/login`);

  try {
    await registerTelegramDestination(
      authCtx,
      {
        telegramChatId: String(formData.get("telegramChatId") ?? ""),
        title: String(formData.get("title") ?? ""),
        chatType: String(formData.get("chatType") ?? "GROUP") as
          "PRIVATE" | "GROUP" | "SUPERGROUP" | "CHANNEL",
        username: String(formData.get("username") ?? ""),
        isVerified: formData.get("isVerified") === "on",
      },
      await getMeta(),
    );
    revalidatePath(`/${locale}/admin/telegram`);
    revalidatePath(`/${locale}/admin/announcements`);
    return { status: "success" };
  } catch (error) {
    return {
      status: "error",
      message: error instanceof AppError ? error.message : "Failed to save destination.",
    };
  }
}

export async function sendTestMessageAction(
  _prev: TelegramActionState,
  formData: FormData,
): Promise<TelegramActionState> {
  const locale = normalizeLocale(formData.get("locale"));
  const authCtx = await getCurrentAuthContext();
  if (!authCtx) redirect(`/${locale}/login`);

  try {
    await sendAdminTestMessage(
      authCtx,
      {
        destinationId: String(formData.get("destinationId") ?? ""),
        message: String(formData.get("message") ?? ""),
      },
      await getMeta(),
    );
    revalidatePath(`/${locale}/admin/telegram`);
    return { status: "success" };
  } catch (error) {
    return {
      status: "error",
      message: error instanceof AppError ? error.message : "Test message failed.",
    };
  }
}

export async function saveTemplateAction(
  _prev: TelegramActionState,
  formData: FormData,
): Promise<TelegramActionState> {
  const locale = normalizeLocale(formData.get("locale"));
  const authCtx = await getCurrentAuthContext();
  if (!authCtx) redirect(`/${locale}/login`);

  try {
    await saveMessageTemplate(
      authCtx,
      {
        slug: String(formData.get("slug") ?? ""),
        name: String(formData.get("name") ?? ""),
        category: String(formData.get("category") ?? "GENERAL_ANNOUNCEMENT") as
          | "ACCOUNT_SECURITY"
          | "RECRUITMENT"
          | "TASK_ASSIGNED"
          | "TASK_REVIEWED"
          | "POINTS_UPDATED"
          | "RANK_UPDATED"
          | "EVENT_ANNOUNCEMENT"
          | "EVENT_REMINDER"
          | "COMPETITION_UPDATE"
          | "COMPETITION_RESULT"
          | "GENERAL_ANNOUNCEMENT",
        bodyEn: String(formData.get("bodyEn") ?? ""),
        bodyAr: String(formData.get("bodyAr") ?? ""),
      },
      await getMeta(),
    );
    revalidatePath(`/${locale}/admin/telegram`);
    return { status: "success" };
  } catch (error) {
    return {
      status: "error",
      message: error instanceof AppError ? error.message : "Failed to save template.",
    };
  }
}

export async function createAnnouncementAction(
  _prev: TelegramActionState,
  formData: FormData,
): Promise<TelegramActionState> {
  const locale = normalizeLocale(formData.get("locale"));
  const authCtx = await getCurrentAuthContext();
  if (!authCtx) redirect(`/${locale}/login`);

  try {
    await createAnnouncement(
      authCtx,
      {
        slug: String(formData.get("slug") ?? ""),
        titleEn: String(formData.get("titleEn") ?? ""),
        titleAr: String(formData.get("titleAr") ?? ""),
        bodyEn: String(formData.get("bodyEn") ?? ""),
        bodyAr: String(formData.get("bodyAr") ?? ""),
        audience: String(formData.get("audience") ?? "ALL_MEMBERS") as
          "PUBLIC" | "ALL_MEMBERS" | "COMMITTEE" | "INTERNAL_ADMINS",
        isPublic: formData.get("isPublic") === "on",
        telegramDestinationId: String(formData.get("telegramDestinationId") ?? ""),
      },
      await getMeta(),
    );
    revalidatePath(`/${locale}/admin/announcements`);
    return { status: "success" };
  } catch (error) {
    return {
      status: "error",
      message: error instanceof AppError ? error.message : "Failed to create announcement.",
    };
  }
}

export async function publishAnnouncementAction(
  _prev: TelegramActionState,
  formData: FormData,
): Promise<TelegramActionState> {
  const locale = normalizeLocale(formData.get("locale"));
  const authCtx = await getCurrentAuthContext();
  if (!authCtx) redirect(`/${locale}/login`);

  try {
    await publishAnnouncement(
      authCtx,
      {
        announcementId: String(formData.get("announcementId") ?? ""),
        status: String(formData.get("status") ?? "PUBLISHED") as
          "DRAFT" | "SCHEDULED" | "PUBLISHED" | "ARCHIVED" | "CANCELLED",
        dispatchToTelegram: formData.get("dispatchToTelegram") === "on",
      },
      await getMeta(),
    );
    revalidatePath(`/${locale}/admin/announcements`);
    revalidatePath(`/${locale}/admin/telegram`);
    revalidatePath(`/${locale}`);
    return { status: "success" };
  } catch (error) {
    return {
      status: "error",
      message: error instanceof AppError ? error.message : "Failed to publish announcement.",
    };
  }
}

export async function retryDeliveryAction(
  _prev: TelegramActionState,
  formData: FormData,
): Promise<TelegramActionState> {
  const locale = normalizeLocale(formData.get("locale"));
  const authCtx = await getCurrentAuthContext();
  if (!authCtx) redirect(`/${locale}/login`);

  try {
    await retryTelegramDelivery(authCtx, String(formData.get("deliveryId") ?? ""), await getMeta());
    revalidatePath(`/${locale}/admin/telegram`);
    return { status: "success" };
  } catch (error) {
    return {
      status: "error",
      message: error instanceof AppError ? error.message : "Retry failed.",
    };
  }
}

export async function generateLinkCodeAction(
  _prev: TelegramActionState,
  formData: FormData,
): Promise<TelegramActionState> {
  const locale = normalizeLocale(formData.get("locale"));
  const authCtx = await getCurrentAuthContext();
  if (!authCtx) redirect(`/${locale}/login`);

  try {
    const meta = await getMeta();
    const res = await generateMemberTelegramLinkCode(authCtx, meta.origin);
    return { status: "success", linkCode: res.rawCode };
  } catch (error) {
    return {
      status: "error",
      message: error instanceof AppError ? error.message : "Could not generate link code.",
    };
  }
}

export async function unlinkTelegramAction(
  _prev: TelegramActionState,
  formData: FormData,
): Promise<TelegramActionState> {
  const locale = normalizeLocale(formData.get("locale"));
  const authCtx = await getCurrentAuthContext();
  if (!authCtx) redirect(`/${locale}/login`);

  try {
    await unlinkMemberTelegram(authCtx, authCtx.userId, await getMeta());
    revalidatePath(`/${locale}/workspace/notifications`);
    revalidatePath(`/${locale}/settings`);
    return { status: "success" };
  } catch (error) {
    return {
      status: "error",
      message: error instanceof AppError ? error.message : "Could not unlink account.",
    };
  }
}

export async function updateNotificationPrefAction(
  _prev: TelegramActionState,
  formData: FormData,
): Promise<TelegramActionState> {
  const locale = normalizeLocale(formData.get("locale"));
  const authCtx = await getCurrentAuthContext();
  if (!authCtx) redirect(`/${locale}/login`);

  try {
    await updateMemberNotificationPreference(
      authCtx,
      String(formData.get("category") ?? "GENERAL_ANNOUNCEMENT") as
        | "ACCOUNT_SECURITY"
        | "RECRUITMENT"
        | "TASK_ASSIGNED"
        | "TASK_REVIEWED"
        | "POINTS_UPDATED"
        | "RANK_UPDATED"
        | "EVENT_ANNOUNCEMENT"
        | "EVENT_REMINDER"
        | "COMPETITION_UPDATE"
        | "COMPETITION_RESULT"
        | "GENERAL_ANNOUNCEMENT",
      formData.get("enabled") === "on",
    );
    revalidatePath(`/${locale}/workspace/notifications`);
    return { status: "success" };
  } catch (error) {
    return {
      status: "error",
      message: error instanceof AppError ? error.message : "Failed to save preference.",
    };
  }
}

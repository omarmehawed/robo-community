"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { DEFAULT_LOCALE, isSupportedLocale, type Locale } from "@/i18n";
import { AppError } from "@/lib/errors";
import { getCurrentAuthContext } from "@/modules/auth-server";
import {
  adminUnlinkTelegramAccount,
  retryTelegramDeliveryById,
  updateTelegramMessageTemplate,
} from "../services/telegram-center.service";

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

export interface TelegramCenterActionState {
  status: "idle" | "success" | "error";
  message?: string;
}

export async function retryTelegramDeliveryAction(
  _prev: TelegramCenterActionState,
  formData: FormData,
): Promise<TelegramCenterActionState> {
  const locale = normalizeLocale(formData.get("locale"));
  const authCtx = await getCurrentAuthContext();
  if (!authCtx) redirect(`/${locale}/login`);

  try {
    const deliveryId = String(formData.get("deliveryId") ?? "");
    await retryTelegramDeliveryById(authCtx, deliveryId, await getMeta());
    revalidatePath(`/${locale}/admin/telegram/deliveries`);
    return { status: "success", message: "Delivery re-queued for immediate processing." };
  } catch (error) {
    return {
      status: "error",
      message: error instanceof AppError ? error.message : "Failed to retry delivery.",
    };
  }
}

export async function adminUnlinkTelegramAccountAction(
  _prev: TelegramCenterActionState,
  formData: FormData,
): Promise<TelegramCenterActionState> {
  const locale = normalizeLocale(formData.get("locale"));
  const authCtx = await getCurrentAuthContext();
  if (!authCtx) redirect(`/${locale}/login`);

  try {
    const userId = String(formData.get("userId") ?? "");
    await adminUnlinkTelegramAccount(authCtx, userId, await getMeta());
    revalidatePath(`/${locale}/admin/telegram/linked-accounts`);
    revalidatePath(`/${locale}/admin/audit-logs`);
    return { status: "success", message: "Telegram account disconnected safely." };
  } catch (error) {
    return {
      status: "error",
      message: error instanceof AppError ? error.message : "Failed to disconnect Telegram account.",
    };
  }
}

export async function updateTelegramMessageTemplateAction(
  _prev: TelegramCenterActionState,
  formData: FormData,
): Promise<TelegramCenterActionState> {
  const locale = normalizeLocale(formData.get("locale"));
  const authCtx = await getCurrentAuthContext();
  if (!authCtx) redirect(`/${locale}/login`);

  try {
    const templateId = String(formData.get("templateId") ?? "");
    const restoreDefault = formData.get("restoreDefault") === "true";
    const rawLang = String(formData.get("language") ?? "AR");
    const language = rawLang === "EN" ? "EN" : "AR";
    const title = String(formData.get("title") ?? "");
    const body = String(formData.get("body") ?? "");
    const isEnabled = formData.get("isEnabled") === "true";

    await updateTelegramMessageTemplate(
      authCtx,
      templateId,
      restoreDefault ? { restoreDefault: true } : { language, title, body, isEnabled },
      await getMeta(),
    );

    revalidatePath(`/${locale}/admin/telegram/templates`);
    revalidatePath(`/${locale}/admin/audit-logs`);
    return {
      status: "success",
      message: restoreDefault
        ? "Template restored to seeded Arabic default."
        : "Template saved successfully.",
    };
  } catch (error) {
    return {
      status: "error",
      message: error instanceof AppError ? error.message : "Failed to update template.",
    };
  }
}

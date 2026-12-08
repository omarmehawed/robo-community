"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { UserDateFormat, UserThemePreference, UserTimeFormat } from "@/generated/prisma/client";
import { DEFAULT_LOCALE, isSupportedLocale, type Locale } from "@/i18n";
import { AppError } from "@/lib/errors";
import { getCurrentAuthContext } from "@/modules/auth-server";
import {
  deactivateOwnAccount,
  revokeAllOtherOwnSessions,
  revokeAllOwnSessionsIncludingCurrent,
  revokeOwnSession,
  updateOwnPreferences,
  updateOwnProfile,
} from "../services/account.service";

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

export interface AccountActionState {
  status: "idle" | "success" | "error";
  message?: string;
  appliedLocale?: Locale;
}

export async function updateOwnProfileAction(
  _prev: AccountActionState,
  formData: FormData,
): Promise<AccountActionState> {
  const locale = normalizeLocale(formData.get("locale"));
  const authCtx = await getCurrentAuthContext();
  if (!authCtx) redirect(`/${locale}/login`);

  try {
    await updateOwnProfile(
      authCtx,
      {
        firstName: String(formData.get("firstName") ?? ""),
        lastName: String(formData.get("lastName") ?? ""),
        phone: String(formData.get("phone") ?? "").trim() || null,
        bio: String(formData.get("bio") ?? "").trim() || null,
      },
      await getMeta(),
    );

    revalidatePath(`/${locale}/profile`);
    revalidatePath(`/${locale}/settings`);
    revalidatePath(`/${locale}/workspace`);
    return { status: "success", message: "Profile updated successfully." };
  } catch (error) {
    return {
      status: "error",
      message: error instanceof AppError ? error.message : "Failed to update profile.",
    };
  }
}

export async function updateOwnPreferencesAction(
  _prev: AccountActionState,
  formData: FormData,
): Promise<AccountActionState> {
  const locale = normalizeLocale(formData.get("locale"));
  const authCtx = await getCurrentAuthContext();
  if (!authCtx) redirect(`/${locale}/login`);

  try {
    const rawLocale = String(formData.get("preferredLocale") ?? locale);
    const nextLocale: Locale = rawLocale === "ar" ? "ar" : "en";
    const timezone = String(formData.get("timezone") ?? "Africa/Cairo");
    const rawDate = String(formData.get("dateFormat") ?? "DD_MM_YYYY");
    const dateFormat =
      rawDate === "MM_DD_YYYY" ? UserDateFormat.MM_DD_YYYY : UserDateFormat.DD_MM_YYYY;
    const rawTime = String(formData.get("timeFormat") ?? "H12");
    const timeFormat = rawTime === "H24" ? UserTimeFormat.H24 : UserTimeFormat.H12;

    const result = await updateOwnPreferences(
      authCtx,
      {
        locale: nextLocale,
        timezone,
        dateFormat,
        timeFormat,
        theme: UserThemePreference.LIGHT,
      },
      await getMeta(),
    );

    revalidatePath(`/${locale}/settings`);
    revalidatePath(`/${locale}`, "layout");
    return {
      status: "success",
      message: "Preferences saved.",
      appliedLocale: result.locale,
    };
  } catch (error) {
    return {
      status: "error",
      message: error instanceof AppError ? error.message : "Failed to save preferences.",
    };
  }
}

export async function updateOwnNotificationPrefsAction(
  _prev: AccountActionState,
  formData: FormData,
): Promise<AccountActionState> {
  const locale = normalizeLocale(formData.get("locale"));
  const authCtx = await getCurrentAuthContext();
  if (!authCtx) redirect(`/${locale}/login`);

  try {
    await updateOwnPreferences(
      authCtx,
      {
        inAppNotifications: {
          taskAssignments: formData.get("taskAssignments") === "on",
          pointsAwarded: formData.get("pointsAwarded") === "on",
          competitionUpdates: formData.get("competitionUpdates") === "on",
          committeeAnnouncements: formData.get("committeeAnnouncements") === "on",
          securityAlerts: formData.get("securityAlerts") === "on",
        },
      },
      await getMeta(),
    );

    revalidatePath(`/${locale}/settings/notifications`);
    revalidatePath(`/${locale}/workspace/notifications`);
    return { status: "success", message: "In-app notification preferences saved." };
  } catch (error) {
    return {
      status: "error",
      message:
        error instanceof AppError ? error.message : "Failed to save notification preferences.",
    };
  }
}

export async function revokeOwnSessionAction(
  _prev: AccountActionState,
  formData: FormData,
): Promise<AccountActionState> {
  const locale = normalizeLocale(formData.get("locale"));
  const authCtx = await getCurrentAuthContext();
  if (!authCtx) redirect(`/${locale}/login`);

  const sessionId = String(formData.get("sessionId") ?? "").trim();
  if (sessionId === "ALL_DEVICES") {
    try {
      await revokeAllOwnSessionsIncludingCurrent(authCtx, await getMeta());
    } catch (error) {
      return {
        status: "error",
        message: error instanceof AppError ? error.message : "Failed to log out all devices.",
      };
    }
    redirect(`/${locale}/login`);
  }

  try {
    if (sessionId === "ALL_OTHERS") {
      const { revokedCount } = await revokeAllOtherOwnSessions(authCtx, await getMeta());
      revalidatePath(`/${locale}/settings/security`);
      return {
        status: "success",
        message: `Signed out ${revokedCount} other active session(s).`,
      };
    }

    await revokeOwnSession(authCtx, sessionId, await getMeta());
    revalidatePath(`/${locale}/settings/security`);
    return { status: "success", message: "Session revoked." };
  } catch (error) {
    return {
      status: "error",
      message: error instanceof AppError ? error.message : "Failed to revoke session.",
    };
  }
}

export async function deactivateOwnAccountAction(
  _prev: AccountActionState,
  formData: FormData,
): Promise<AccountActionState> {
  const locale = normalizeLocale(formData.get("locale"));
  const authCtx = await getCurrentAuthContext();
  if (!authCtx) redirect(`/${locale}/login`);

  try {
    await deactivateOwnAccount(
      authCtx,
      {
        currentPassword: String(formData.get("currentPassword") ?? ""),
        confirmation: String(formData.get("confirmation") ?? ""),
      },
      await getMeta(),
    );
  } catch (error) {
    return {
      status: "error",
      message: error instanceof AppError ? error.message : "Failed to deactivate account.",
    };
  }

  redirect(`/${locale}/login?deactivated=1`);
}

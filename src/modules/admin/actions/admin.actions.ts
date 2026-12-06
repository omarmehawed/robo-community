"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { DEFAULT_LOCALE, isSupportedLocale, type Locale } from "@/i18n";
import { AppError } from "@/lib/errors";
import { getCurrentAuthContext } from "@/modules/auth-server";
import { toggleRolePermission } from "../services/admin-rbac.service";
import { updateSystemSettings } from "../services/admin-settings.service";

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

export interface AdminActionState {
  status: "idle" | "success" | "error";
  message?: string;
}

export async function toggleRolePermissionAction(
  _prev: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  const locale = normalizeLocale(formData.get("locale"));
  const authCtx = await getCurrentAuthContext();
  if (!authCtx) {
    redirect(`/${locale}/login`);
  }

  try {
    const roleId = String(formData.get("roleId") ?? "");
    const permissionId = String(formData.get("permissionId") ?? "");
    const granted = formData.get("granted") === "true";

    await toggleRolePermission(authCtx, { roleId, permissionId, granted }, await getMeta());
    revalidatePath(`/${locale}/admin/roles`);
    revalidatePath(`/${locale}/admin/audit-logs`);
    return { status: "success" };
  } catch (error) {
    return {
      status: "error",
      message: error instanceof AppError ? error.message : "Operation failed.",
    };
  }
}

export async function updateSystemSettingsAction(
  _prev: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  const locale = normalizeLocale(formData.get("locale"));
  const authCtx = await getCurrentAuthContext();
  if (!authCtx) {
    redirect(`/${locale}/login`);
  }

  try {
    await updateSystemSettings(
      authCtx,
      {
        platformName: String(formData.get("platformName") ?? ""),
        defaultLocale: formData.get("defaultLocale") === "ar" ? "ar" : "en",
        sessionStandardHours: Number(formData.get("sessionStandardHours") ?? 24),
        sessionRememberDays: Number(formData.get("sessionRememberDays") ?? 14),
        maxConcurrentSessions: Number(formData.get("maxConcurrentSessions") ?? 5),
      },
      await getMeta(),
    );
    revalidatePath(`/${locale}/admin/settings`);
    revalidatePath(`/${locale}/admin/audit-logs`);
    return { status: "success" };
  } catch (error) {
    return {
      status: "error",
      message: error instanceof AppError ? error.message : "Failed to save settings.",
    };
  }
}

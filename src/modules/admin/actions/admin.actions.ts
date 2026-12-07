"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { DEFAULT_LOCALE, isSupportedLocale, type Locale } from "@/i18n";
import { AppError } from "@/lib/errors";
import { getCurrentAuthContext } from "@/modules/auth-server";
import {
  type OverrideEffectValue,
  type PermissionScopeValue,
  type SystemRoleValue,
} from "@/modules/rbac";
import {
  changeUserSystemRole,
  createUserPermissionOverride,
  revokeUserPermissionOverride,
  setFunctionalRolePermission,
} from "../services/admin-rbac.service";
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
    const functionalRoleId = String(
      formData.get("functionalRoleId") ?? formData.get("roleId") ?? "",
    );
    const permissionId = String(formData.get("permissionId") ?? "");
    const granted = formData.get("granted") === "true";
    const rawScope = String(formData.get("scope") ?? "").trim();
    const scope =
      rawScope === "GLOBAL" || rawScope === "COMMITTEE" || rawScope === "OWN"
        ? (rawScope as PermissionScopeValue)
        : undefined;

    await setFunctionalRolePermission(
      authCtx,
      {
        functionalRoleId,
        permissionId,
        granted,
        ...(scope ? { scope } : {}),
      },
      await getMeta(),
    );
    revalidatePath(`/${locale}/admin/roles`);
    revalidatePath(`/${locale}/admin/users`);
    revalidatePath(`/${locale}/admin/audit-logs`);
    return { status: "success" };
  } catch (error) {
    return {
      status: "error",
      message: error instanceof AppError ? error.message : "Operation failed.",
    };
  }
}

export async function createExternalPermissionOverrideAction(
  _prev: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  const locale = normalizeLocale(formData.get("locale"));
  const authCtx = await getCurrentAuthContext();
  if (!authCtx) {
    redirect(`/${locale}/login`);
  }

  try {
    const userId = String(formData.get("userId") ?? "");
    const permissionId = String(formData.get("permissionId") ?? "");
    const effect =
      String(formData.get("effect") ?? "GRANT") === "DENY"
        ? ("DENY" as OverrideEffectValue)
        : ("GRANT" as OverrideEffectValue);
    const rawScope = String(formData.get("scope") ?? "COMMITTEE");
    const scope = (
      rawScope === "GLOBAL" || rawScope === "COMMITTEE" || rawScope === "OWN"
        ? rawScope
        : "COMMITTEE"
    ) as PermissionScopeValue;
    const committeeId = String(formData.get("committeeId") ?? "").trim() || null;
    const reason = String(formData.get("reason") ?? "");

    await createUserPermissionOverride(
      authCtx,
      { userId, permissionId, effect, scope, committeeId, reason },
      await getMeta(),
    );
    revalidatePath(`/${locale}/admin/users/${userId}`);
    revalidatePath(`/${locale}/admin/users`);
    revalidatePath(`/${locale}/admin/audit-logs`);
    return { status: "success" };
  } catch (error) {
    return {
      status: "error",
      message: error instanceof AppError ? error.message : "Failed to save permission override.",
    };
  }
}

export async function revokeExternalPermissionOverrideAction(
  _prev: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  const locale = normalizeLocale(formData.get("locale"));
  const authCtx = await getCurrentAuthContext();
  if (!authCtx) {
    redirect(`/${locale}/login`);
  }

  try {
    const overrideId = String(formData.get("overrideId") ?? "");
    const userId = String(formData.get("userId") ?? "");
    const reason = String(formData.get("reason") ?? "");

    await revokeUserPermissionOverride(authCtx, { overrideId, reason }, await getMeta());
    if (userId) revalidatePath(`/${locale}/admin/users/${userId}`);
    revalidatePath(`/${locale}/admin/users`);
    revalidatePath(`/${locale}/admin/audit-logs`);
    return { status: "success" };
  } catch (error) {
    return {
      status: "error",
      message: error instanceof AppError ? error.message : "Failed to revoke override.",
    };
  }
}

export async function changeUserSystemRoleAction(
  _prev: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  const locale = normalizeLocale(formData.get("locale"));
  const authCtx = await getCurrentAuthContext();
  if (!authCtx) {
    redirect(`/${locale}/login`);
  }

  try {
    const targetUserId = String(formData.get("targetUserId") ?? "");
    const newSystemRole =
      String(formData.get("newSystemRole") ?? "STUDENT") === "SUPER_ADMIN"
        ? ("SUPER_ADMIN" as SystemRoleValue)
        : ("STUDENT" as SystemRoleValue);
    const reason = String(formData.get("reason") ?? "");

    await changeUserSystemRole(authCtx, { targetUserId, newSystemRole, reason }, await getMeta());
    revalidatePath(`/${locale}/admin/users/${targetUserId}`);
    revalidatePath(`/${locale}/admin/users`);
    revalidatePath(`/${locale}/admin/audit-logs`);
    return { status: "success" };
  } catch (error) {
    return {
      status: "error",
      message: error instanceof AppError ? error.message : "Failed to change System Role.",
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

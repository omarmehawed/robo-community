"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { DEFAULT_LOCALE, isSupportedLocale, type Locale } from "@/i18n";
import { AppError } from "@/lib/errors";
import { getCurrentAuthContext } from "@/modules/auth-server";
import { type FunctionalRoleValue, type SystemRoleValue } from "@/modules/rbac";
import { updateFunctionalRoleMetadata } from "../services/admin-rbac.service";
import {
  adminRevokeAllUserSessions,
  adminRevokeUserSession,
  adminSetForcePasswordReset,
  adminTriggerPasswordReset,
  assignUserFunctionalRole,
  bulkUserAction,
  createAdminUser,
  deleteAdminUser,
  updateAdminUserProfile,
} from "../services/admin-users.service";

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

export interface AdminUserActionState {
  status: "idle" | "success" | "error";
  message?: string;
  generatedLinkPath?: string;
  expiresAtIso?: string;
  createdUserId?: string;
  bulkSummary?: {
    succeededCount: number;
    failedCount: number;
    failures: Array<{ userId: string; reason: string }>;
  };
}

export async function createAdminUserAction(
  _prev: AdminUserActionState,
  formData: FormData,
): Promise<AdminUserActionState> {
  const locale = normalizeLocale(formData.get("locale"));
  const authCtx = await getCurrentAuthContext();
  if (!authCtx) redirect(`/${locale}/login`);

  try {
    const rawSystemRole = String(formData.get("systemRole") ?? "STUDENT");
    const systemRole: SystemRoleValue = rawSystemRole === "SUPER_ADMIN" ? "SUPER_ADMIN" : "STUDENT";
    const rawFuncRole = String(formData.get("functionalRole") ?? "").trim();
    const functionalRole = (rawFuncRole || null) as FunctionalRoleValue | null;
    const committeeId = String(formData.get("committeeId") ?? "").trim() || null;
    const password = String(formData.get("password") ?? "");
    const mustChangePassword = formData.get("mustChangePassword") === "true";

    const result = await createAdminUser(
      authCtx,
      {
        firstName: String(formData.get("firstName") ?? ""),
        lastName: String(formData.get("lastName") ?? ""),
        displayName: String(formData.get("displayName") ?? "").trim() || undefined,
        username: String(formData.get("username") ?? ""),
        email: String(formData.get("email") ?? "").trim() || null,
        phone: String(formData.get("phone") ?? "").trim() || null,
        systemRole,
        functionalRole,
        committeeId,
        academicId: String(formData.get("academicId") ?? "").trim() || null,
        academicYear: String(formData.get("academicYear") ?? "").trim() || null,
        faculty: String(formData.get("faculty") ?? "").trim() || null,
        department: String(formData.get("department") ?? "").trim() || null,
        password,
        mustChangePassword,
      },
      await getMeta(),
    );

    revalidatePath(`/${locale}/admin/users`);
    revalidatePath(`/${locale}/admin/audit-logs`);

    return {
      status: "success",
      message: "User account created successfully.",
      createdUserId: result.id,
    };
  } catch (error) {
    return {
      status: "error",
      message: error instanceof AppError ? error.message : "Failed to create user.",
    };
  }
}

export async function bulkUserActionAction(
  _prev: AdminUserActionState,
  formData: FormData,
): Promise<AdminUserActionState> {
  const locale = normalizeLocale(formData.get("locale"));
  const authCtx = await getCurrentAuthContext();
  if (!authCtx) redirect(`/${locale}/login`);

  try {
    const actionRaw = String(formData.get("bulkAction") ?? "");
    if (
      actionRaw !== "ACTIVATE" &&
      actionRaw !== "SUSPEND" &&
      actionRaw !== "ASSIGN_FUNCTIONAL_ROLE"
    ) {
      return { status: "error", message: "Invalid bulk action." };
    }
    const userIds = formData
      .getAll("userIds")
      .map((v) => String(v))
      .flatMap((v) => v.split(","))
      .map((v) => v.trim())
      .filter(Boolean);

    const rawFuncRole = String(formData.get("functionalRole") ?? "").trim();
    const functionalRole = (rawFuncRole || null) as FunctionalRoleValue | null;
    const committeeId = String(formData.get("committeeId") ?? "").trim() || null;
    const reason = String(formData.get("reason") ?? "").trim() || undefined;

    const result = await bulkUserAction(
      authCtx,
      {
        action: actionRaw,
        userIds,
        functionalRole,
        committeeId,
        reason,
      },
      await getMeta(),
    );

    revalidatePath(`/${locale}/admin/users`);
    revalidatePath(`/${locale}/admin/audit-logs`);

    return {
      status: result.failed.length > 0 && result.succeeded.length === 0 ? "error" : "success",
      message: `Completed: ${result.succeeded.length} succeeded, ${result.failed.length} failed.`,
      bulkSummary: {
        succeededCount: result.succeeded.length,
        failedCount: result.failed.length,
        failures: result.failed,
      },
    };
  } catch (error) {
    return {
      status: "error",
      message: error instanceof AppError ? error.message : "Bulk operation failed.",
    };
  }
}

export async function updateAdminUserProfileAction(
  _prev: AdminUserActionState,
  formData: FormData,
): Promise<AdminUserActionState> {
  const locale = normalizeLocale(formData.get("locale"));
  const authCtx = await getCurrentAuthContext();
  if (!authCtx) redirect(`/${locale}/login`);

  try {
    const userId = String(formData.get("userId") ?? "");
    const rawStatus = String(formData.get("status") ?? "").trim();
    const status =
      rawStatus === "ACTIVE" || rawStatus === "SUSPENDED" || rawStatus === "FROZEN"
        ? rawStatus
        : undefined;

    await updateAdminUserProfile(
      authCtx,
      userId,
      {
        firstName: String(formData.get("firstName") ?? "").trim() || null,
        lastName: String(formData.get("lastName") ?? "").trim() || null,
        displayName: String(formData.get("displayName") ?? ""),
        username: String(formData.get("username") ?? ""),
        phone: String(formData.get("phone") ?? "").trim() || null,
        bio: String(formData.get("bio") ?? "").trim() || null,
        academicId: String(formData.get("academicId") ?? "").trim() || null,
        academicYear: String(formData.get("academicYear") ?? "").trim() || null,
        faculty: String(formData.get("faculty") ?? "").trim() || null,
        department: String(formData.get("department") ?? "").trim() || null,
        ...(status ? { status } : {}),
        removeAvatar: formData.get("removeAvatar") === "true",
      },
      await getMeta(),
    );

    revalidatePath(`/${locale}/admin/users/${userId}`);
    revalidatePath(`/${locale}/admin/users`);
    revalidatePath(`/${locale}/admin/audit-logs`);
    return { status: "success", message: "User profile updated." };
  } catch (error) {
    return {
      status: "error",
      message: error instanceof AppError ? error.message : "Failed to update user profile.",
    };
  }
}

export async function assignUserFunctionalRoleAction(
  _prev: AdminUserActionState,
  formData: FormData,
): Promise<AdminUserActionState> {
  const locale = normalizeLocale(formData.get("locale"));
  const authCtx = await getCurrentAuthContext();
  if (!authCtx) redirect(`/${locale}/login`);

  try {
    const userId = String(formData.get("userId") ?? "");
    const rawFuncRole = String(formData.get("functionalRole") ?? "").trim();
    const functionalRole = (rawFuncRole || null) as FunctionalRoleValue | null;
    const committeeId = String(formData.get("committeeId") ?? "").trim() || null;
    const reason = String(formData.get("reason") ?? "");

    await assignUserFunctionalRole(
      authCtx,
      userId,
      { functionalRole, committeeId, reason },
      await getMeta(),
    );

    revalidatePath(`/${locale}/admin/users/${userId}`);
    revalidatePath(`/${locale}/admin/users`);
    revalidatePath(`/${locale}/admin/audit-logs`);
    return { status: "success", message: "Functional role assignment updated." };
  } catch (error) {
    return {
      status: "error",
      message: error instanceof AppError ? error.message : "Failed to assign functional role.",
    };
  }
}

export async function adminTriggerPasswordResetAction(
  _prev: AdminUserActionState,
  formData: FormData,
): Promise<AdminUserActionState> {
  const locale = normalizeLocale(formData.get("locale"));
  const authCtx = await getCurrentAuthContext();
  if (!authCtx) redirect(`/${locale}/login`);

  try {
    const userId = String(formData.get("userId") ?? "");
    const result = await adminTriggerPasswordReset(authCtx, userId, await getMeta());
    revalidatePath(`/${locale}/admin/users/${userId}`);
    revalidatePath(`/${locale}/admin/audit-logs`);
    return {
      status: "success",
      message: "Single-use password recovery link generated (valid for 30 minutes).",
      generatedLinkPath: `/${locale}/reset-password?token=${encodeURIComponent(result.resetToken)}`,
      expiresAtIso: result.expiresAt.toISOString(),
    };
  } catch (error) {
    return {
      status: "error",
      message: error instanceof AppError ? error.message : "Failed to generate recovery link.",
    };
  }
}

export async function adminSetForcePasswordResetAction(
  _prev: AdminUserActionState,
  formData: FormData,
): Promise<AdminUserActionState> {
  const locale = normalizeLocale(formData.get("locale"));
  const authCtx = await getCurrentAuthContext();
  if (!authCtx) redirect(`/${locale}/login`);

  try {
    const userId = String(formData.get("userId") ?? "");
    const mustChangePassword = formData.get("mustChangePassword") === "true";
    await adminSetForcePasswordReset(authCtx, userId, mustChangePassword, await getMeta());
    revalidatePath(`/${locale}/admin/users/${userId}`);
    revalidatePath(`/${locale}/admin/audit-logs`);
    return {
      status: "success",
      message: mustChangePassword
        ? "User will be required to change password on next access."
        : "Forced password reset requirement cleared.",
    };
  } catch (error) {
    return {
      status: "error",
      message: error instanceof AppError ? error.message : "Failed to update security flag.",
    };
  }
}

export async function adminRevokeUserSessionAction(
  _prev: AdminUserActionState,
  formData: FormData,
): Promise<AdminUserActionState> {
  const locale = normalizeLocale(formData.get("locale"));
  const authCtx = await getCurrentAuthContext();
  if (!authCtx) redirect(`/${locale}/login`);

  try {
    const userId = String(formData.get("userId") ?? "");
    const sessionId = String(formData.get("sessionId") ?? "").trim();
    if (sessionId === "ALL") {
      await adminRevokeAllUserSessions(authCtx, userId, await getMeta());
    } else {
      await adminRevokeUserSession(authCtx, userId, sessionId, await getMeta());
    }
    revalidatePath(`/${locale}/admin/users/${userId}`);
    revalidatePath(`/${locale}/admin/audit-logs`);
    return {
      status: "success",
      message: sessionId === "ALL" ? "All active sessions revoked." : "Session revoked.",
    };
  } catch (error) {
    return {
      status: "error",
      message: error instanceof AppError ? error.message : "Failed to revoke session.",
    };
  }
}

export async function deleteAdminUserAction(
  _prev: AdminUserActionState,
  formData: FormData,
): Promise<AdminUserActionState> {
  const locale = normalizeLocale(formData.get("locale"));
  const authCtx = await getCurrentAuthContext();
  if (!authCtx) redirect(`/${locale}/login`);

  try {
    const userId = String(formData.get("userId") ?? "");
    const deleted = await deleteAdminUser(authCtx, userId, await getMeta());
    revalidatePath(`/${locale}/admin/users`);
    revalidatePath(`/${locale}/admin/audit-logs`);
    return {
      status: "success",
      message: `User @${deleted.username} deleted successfully.`,
    };
  } catch (error) {
    return {
      status: "error",
      message: error instanceof AppError ? error.message : "Failed to delete user.",
    };
  }
}

export async function updateFunctionalRoleMetadataAction(
  _prev: AdminUserActionState,
  formData: FormData,
): Promise<AdminUserActionState> {
  const locale = normalizeLocale(formData.get("locale"));
  const authCtx = await getCurrentAuthContext();
  if (!authCtx) redirect(`/${locale}/login`);

  try {
    const functionalRoleId = String(formData.get("functionalRoleId") ?? "");
    const descriptionEn = String(formData.get("descriptionEn") ?? "");
    const descriptionAr = String(formData.get("descriptionAr") ?? "");

    await updateFunctionalRoleMetadata(
      authCtx,
      { functionalRoleId, descriptionEn, descriptionAr },
      await getMeta(),
    );

    revalidatePath(`/${locale}/admin/roles`);
    revalidatePath(`/${locale}/admin/audit-logs`);
    return { status: "success", message: "Role descriptions updated." };
  } catch (error) {
    return {
      status: "error",
      message: error instanceof AppError ? error.message : "Failed to update role description.",
    };
  }
}

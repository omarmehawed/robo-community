"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { AuditResult } from "@/generated/prisma/client";
import { isSupportedLocale, DEFAULT_LOCALE, type Locale } from "@/i18n";
import { recordAuditEvent } from "@/modules/audit";
import {
  activateAccountWithToken,
  changeUserPassword,
  completePasswordReset,
  loginUser,
  requestPasswordReset,
  type AuthErrorCode,
} from "../services/auth.service";
import {
  getCurrentAuthContext,
  logoutCurrentSession,
  type SessionRequestMeta,
} from "../services/session.service";

async function getRequestMeta(): Promise<SessionRequestMeta> {
  const h = await headers();
  const forwarded = h.get("x-forwarded-for");
  const ipAddress = forwarded ? (forwarded.split(",")[0]?.trim() ?? null) : h.get("x-real-ip");
  const userAgent = h.get("user-agent");
  return { ipAddress, userAgent };
}

function normalizeLocale(raw: FormDataEntryValue | null): Locale {
  if (typeof raw === "string" && isSupportedLocale(raw)) return raw;
  return DEFAULT_LOCALE;
}

export interface AuthActionState {
  status: "idle" | "success" | "error";
  errorCode?: AuthErrorCode;
  retryAfterSeconds?: number;
  fieldErrors?: Record<string, string[]>;
}

export async function loginAction(
  _prevState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const locale = normalizeLocale(formData.get("locale"));
  const meta = await getRequestMeta();

  const result = await loginUser(
    {
      username: String(formData.get("username") ?? ""),
      password: String(formData.get("password") ?? ""),
      rememberMe: formData.get("rememberMe") === "on",
    },
    meta,
  );

  if (!result.ok) {
    return {
      status: "error",
      errorCode: result.errorCode,
      ...(result.retryAfterSeconds !== undefined
        ? { retryAfterSeconds: result.retryAfterSeconds }
        : {}),
    };
  }

  const nextPath = String(formData.get("next") ?? "");
  // Strictly allow only same-origin relative paths starting with `/${locale}/`
  if (nextPath.startsWith(`/${locale}/`) && !nextPath.startsWith("//")) {
    redirect(nextPath);
  }

  redirect(result.hasAdminAccess ? `/${locale}/admin` : `/${locale}/workspace`);
}

export async function logoutAction(formData: FormData): Promise<void> {
  const locale = normalizeLocale(formData.get("locale"));
  const meta = await getRequestMeta();
  const { userId } = await logoutCurrentSession();

  if (userId) {
    await recordAuditEvent({
      actorUserId: userId,
      action: "AUTH_LOGOUT",
      targetType: "User",
      targetId: userId,
      result: AuditResult.SUCCESS,
      ipAddress: meta.ipAddress ?? null,
      userAgent: meta.userAgent ?? null,
    });
  }

  redirect(`/${locale}/login`);
}

export async function activateAccountAction(
  _prevState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const meta = await getRequestMeta();
  const result = await activateAccountWithToken(
    {
      token: String(formData.get("token") ?? ""),
      password: String(formData.get("password") ?? ""),
      confirmPassword: String(formData.get("confirmPassword") ?? ""),
    },
    meta,
  );

  if (!result.ok) {
    return {
      status: "error",
      errorCode: result.errorCode,
      ...(result.retryAfterSeconds !== undefined
        ? { retryAfterSeconds: result.retryAfterSeconds }
        : {}),
      ...(result.fieldErrors ? { fieldErrors: result.fieldErrors } : {}),
    };
  }

  return { status: "success" };
}

export async function forgotPasswordAction(
  _prevState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const meta = await getRequestMeta();
  const result = await requestPasswordReset(
    {
      username: String(formData.get("username") ?? ""),
    },
    meta,
  );

  if (!result.ok) {
    return {
      status: "error",
      errorCode: result.errorCode,
      ...(result.retryAfterSeconds !== undefined
        ? { retryAfterSeconds: result.retryAfterSeconds }
        : {}),
      ...(result.fieldErrors ? { fieldErrors: result.fieldErrors } : {}),
    };
  }

  return { status: "success" };
}

export async function resetPasswordAction(
  _prevState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const meta = await getRequestMeta();
  const result = await completePasswordReset(
    {
      token: String(formData.get("token") ?? ""),
      password: String(formData.get("password") ?? ""),
      confirmPassword: String(formData.get("confirmPassword") ?? ""),
    },
    meta,
  );

  if (!result.ok) {
    return {
      status: "error",
      errorCode: result.errorCode,
      ...(result.retryAfterSeconds !== undefined
        ? { retryAfterSeconds: result.retryAfterSeconds }
        : {}),
      ...(result.fieldErrors ? { fieldErrors: result.fieldErrors } : {}),
    };
  }

  return { status: "success" };
}

export async function changePasswordAction(
  _prevState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const locale = normalizeLocale(formData.get("locale"));
  const authCtx = await getCurrentAuthContext();
  if (!authCtx) {
    redirect(`/${locale}/login`);
  }

  const meta = await getRequestMeta();
  const result = await changeUserPassword(
    authCtx,
    {
      currentPassword: String(formData.get("currentPassword") ?? ""),
      newPassword: String(formData.get("newPassword") ?? ""),
      confirmNewPassword: String(formData.get("confirmNewPassword") ?? ""),
    },
    meta,
  );

  if (!result.ok) {
    return {
      status: "error",
      errorCode: result.errorCode,
      ...(result.fieldErrors ? { fieldErrors: result.fieldErrors } : {}),
    };
  }

  return { status: "success" };
}

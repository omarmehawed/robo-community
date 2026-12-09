"use client";

import { LogIn, Send, X } from "lucide-react";
import Link from "next/link";
import { useActionState, useState, useSyncExternalStore } from "react";
import { PasswordField } from "@/components/auth/password-field";
import { Alert, Avatar, Button, Input, Label } from "@/components/ui";
import { type AuthCopy } from "@/content/auth/copy";
import { type Locale } from "@/i18n";
import { loginAction, type AuthActionState } from "@/modules/auth";

const initialState: AuthActionState = { status: "idle" };

export interface LoginFormProps {
  locale: Locale;
  copy: AuthCopy;
  nextPath?: string;
  telegramError?: string;
}

function getTelegramErrorMessage(code: string, isAr: boolean): string {
  switch (code) {
    case "TELEGRAM_NOT_LINKED":
      return isAr
        ? "حساب تيليجرام هذا غير مرتبط بأي حساب في ROBO. سجّل الدخول أولاً بكلمة المرور ثم اربط تيليجرام من إعدادات الحساب."
        : "This Telegram account is not linked to an existing ROBO account. Sign in with your password first and connect Telegram in Account Settings.";
    case "TELEGRAM_OIDC_UNCONFIGURED":
      return isAr
        ? "تسجيل الدخول عبر تيليجرام غير مفعّل بعد على الخادم (يرجى ضبط متغيرات TELEGRAM_OIDC_*)."
        : "Login with Telegram is not yet configured on the server (TELEGRAM_OIDC_* env variables required).";
    case "TELEGRAM_OIDC_REPLAYED":
    case "TELEGRAM_OIDC_INVALID_STATE":
      return isAr
        ? "انتهت صلاحية جلسة التحقق من تيليجرام أو تم استخدامها مسبقًا. يرجى المحاولة مرة أخرى."
        : "The Telegram authorization request expired or was already used. Please try again.";
    case "ACCOUNT_INACTIVE":
      return isAr
        ? "حسابك غير نشط حاليًا ولا يمكن تسجيل الدخول."
        : "Your ROBO account is currently inactive and cannot sign in.";
    default:
      return isAr
        ? "تعذر إتمام تسجيل الدخول عبر تيليجرام. يرجى المحاولة مرة أخرى."
        : "Could not complete Login with Telegram. Please try again.";
  }
}

interface LastUsedAccount {
  displayName: string;
  username: string;
  avatarFileId?: string | null;
}

function subscribeStorage(callback: () => void) {
  window.addEventListener("storage", callback);
  return () => window.removeEventListener("storage", callback);
}

function readLastAccountSnapshot(): string | null {
  try {
    return window.localStorage.getItem("robo_last_account");
  } catch {
    return null;
  }
}

function parseLastAccount(raw: string | null): LastUsedAccount | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<LastUsedAccount>;
    if (typeof parsed.displayName === "string" && typeof parsed.username === "string") {
      return {
        displayName: parsed.displayName,
        username: parsed.username,
        avatarFileId: typeof parsed.avatarFileId === "string" ? parsed.avatarFileId : null,
      };
    }
  } catch {
    // Ignore malformed storage
  }
  return null;
}

export function LoginForm({ locale, copy, nextPath, telegramError }: LoginFormProps) {
  const isAr = locale === "ar";
  const [state, formAction, pending] = useActionState(loginAction, initialState);
  const rawLastAccount = useSyncExternalStore(
    subscribeStorage,
    readLastAccountSnapshot,
    () => null,
  );
  const [dismissed, setDismissed] = useState(false);
  const lastAccount = dismissed ? null : parseLastAccount(rawLastAccount);
  const useLastAccount = lastAccount !== null;
  const telegramStartHref = `/api/auth/telegram/start?locale=${locale}${nextPath ? `&next=${encodeURIComponent(nextPath)}` : ""}`;

  function clearLastAccount() {
    setDismissed(true);
    try {
      window.localStorage.removeItem("robo_last_account");
    } catch {
      // Ignore storage errors
    }
  }

  return (
    <form action={formAction} className="flex flex-col gap-4" noValidate={false}>
      <input type="hidden" name="locale" value={locale} />
      {nextPath ? <input type="hidden" name="next" value={nextPath} /> : null}

      {telegramError ? (
        <Alert variant="warning">{getTelegramErrorMessage(telegramError, isAr)}</Alert>
      ) : null}

      {state.status === "error" && state.errorCode ? (
        <Alert variant="danger">{copy.errors[state.errorCode]}</Alert>
      ) : null}

      {useLastAccount && lastAccount ? (
        <div className="border-brand-accent/40 bg-brand-accent-soft/25 flex items-center justify-between gap-3 rounded-xl border p-3">
          <div className="flex min-w-0 items-center gap-3">
            <Avatar
              {...(lastAccount.avatarFileId
                ? { src: `/api/files/${lastAccount.avatarFileId}` }
                : {})}
              alt={lastAccount.displayName}
              fallback={lastAccount.displayName.slice(0, 2).toUpperCase()}
              size="md"
            />
            <div className="min-w-0 text-start">
              <p className="text-text-muted text-[11px] font-medium">
                {isAr ? "آخر حساب مستخدم" : "Last used account"}
              </p>
              <p className="text-brand-primary truncate text-sm font-semibold">
                {lastAccount.displayName}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={clearLastAccount}
            aria-label={isAr ? "التبديل إلى حساب آخر" : "Switch to another account"}
            title={isAr ? "التبديل إلى حساب آخر" : "Switch account"}
            className="text-text-muted hover:bg-surface hover:text-brand-primary rounded-full p-1.5 transition-colors"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
          <input type="hidden" name="username" value={lastAccount.username} />
        </div>
      ) : (
        <div className="flex flex-col gap-1.5 text-start">
          <Label htmlFor="login-username" required>
            {copy.common.usernameLabel}
          </Label>
          <Input
            id="login-username"
            name="username"
            type="text"
            autoComplete="username"
            placeholder={copy.common.usernamePlaceholder}
            required
          />
        </div>
      )}

      <PasswordField
        id="login-password"
        name="password"
        label={copy.common.passwordLabel}
        labelAction={
          <Link
            href={`/${locale}/forgot-password`}
            className="text-accent-text text-xs font-medium hover:underline"
          >
            {copy.login.forgotPasswordLink}
          </Link>
        }
        placeholder={copy.common.passwordPlaceholder}
        autoComplete="current-password"
        showLabel={copy.common.showPassword}
        hideLabel={copy.common.hidePassword}
      />

      <div className="flex items-center justify-between gap-3 pt-1">
        <label className="text-brand-secondary inline-flex cursor-pointer items-center gap-2 text-xs sm:text-sm">
          <input
            type="checkbox"
            name="rememberMe"
            className="border-border text-brand-primary focus-visible:ring-focus-ring h-4 w-4 rounded"
          />
          <span>{copy.login.rememberMe}</span>
        </label>
      </div>

      <Button
        type="submit"
        variant="primary"
        size="lg"
        loading={pending}
        leadingIcon={<LogIn className="h-4 w-4" aria-hidden="true" />}
        className="mt-1 w-full"
      >
        {pending ? copy.login.submitting : copy.login.submit}
      </Button>

      <div className="relative my-1 flex items-center justify-center">
        <span className="border-border w-full border-t" />
        <span className="bg-surface text-muted-foreground absolute px-2.5 text-xs">
          {isAr ? "أو" : "or"}
        </span>
      </div>

      <Button asChild type="button" variant="outline" size="lg" className="w-full">
        <a href={telegramStartHref}>
          <Send className="text-brand-accent me-2 h-4 w-4" aria-hidden="true" />
          {isAr ? "تسجيل الدخول باستخدام Telegram" : "Login with Telegram"}
        </a>
      </Button>
    </form>
  );
}

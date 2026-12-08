"use client";

import { LogIn, Send } from "lucide-react";
import Link from "next/link";
import { useActionState } from "react";
import { PasswordField } from "@/components/auth/password-field";
import { Alert, Button, Input, Label } from "@/components/ui";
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

export function LoginForm({ locale, copy, nextPath, telegramError }: LoginFormProps) {
  const isAr = locale === "ar";
  const [state, formAction, pending] = useActionState(loginAction, initialState);
  const telegramStartHref = `/api/auth/telegram/start?locale=${locale}${nextPath ? `&next=${encodeURIComponent(nextPath)}` : ""}`;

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

      <div className="border-border mt-2 flex items-center justify-start border-t pt-4">
        <Link
          href={`/${locale}/activate`}
          className="text-brand-secondary hover:text-accent-text text-xs font-medium hover:underline sm:text-sm"
        >
          {copy.login.activateAccountLink}
        </Link>
      </div>
    </form>
  );
}

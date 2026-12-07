"use client";

import { LogIn } from "lucide-react";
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
}

export function LoginForm({ locale, copy, nextPath }: LoginFormProps) {
  const [state, formAction, pending] = useActionState(loginAction, initialState);

  return (
    <form action={formAction} className="flex flex-col gap-4" noValidate={false}>
      <input type="hidden" name="locale" value={locale} />
      {nextPath ? <input type="hidden" name="next" value={nextPath} /> : null}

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

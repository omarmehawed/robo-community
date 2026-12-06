"use client";

import { KeyRound } from "lucide-react";
import Link from "next/link";
import { useActionState } from "react";
import { Alert, Button, Input, Label } from "@/components/ui";
import { type AuthCopy } from "@/content/auth/copy";
import { type Locale } from "@/i18n";
import { forgotPasswordAction, type AuthActionState } from "@/modules/auth";

const initialState: AuthActionState = { status: "idle" };

export interface ForgotPasswordFormProps {
  locale: Locale;
  copy: AuthCopy;
}

export function ForgotPasswordForm({ locale, copy }: ForgotPasswordFormProps) {
  const [state, formAction, pending] = useActionState(forgotPasswordAction, initialState);

  if (state.status === "success") {
    return (
      <div className="flex flex-col items-start gap-4 text-start">
        <Alert variant="success" title={copy.forgotPassword.successTitle}>
          {copy.forgotPassword.successBody}
        </Alert>
        <Button asChild variant="outline" className="w-full">
          <Link href={`/${locale}/reset-password`}>{copy.forgotPassword.haveTokenLink}</Link>
        </Button>
      </div>
    );
  }

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <Alert variant="info">{copy.forgotPassword.adminAssistedNote}</Alert>

      {state.status === "error" && state.errorCode ? (
        <Alert variant="danger">{copy.errors[state.errorCode]}</Alert>
      ) : null}

      <div className="flex flex-col gap-1.5 text-start">
        <Label htmlFor="forgot-username" required>
          {copy.common.usernameLabel}
        </Label>
        <Input
          id="forgot-username"
          name="username"
          type="text"
          autoComplete="username"
          placeholder={copy.common.usernamePlaceholder}
          required
          error={Boolean(state.fieldErrors?.username)}
        />
      </div>

      <Button
        type="submit"
        variant="primary"
        size="lg"
        loading={pending}
        leadingIcon={<KeyRound className="h-4 w-4" aria-hidden="true" />}
        className="mt-1 w-full"
      >
        {pending ? copy.forgotPassword.submitting : copy.forgotPassword.submit}
      </Button>
    </form>
  );
}

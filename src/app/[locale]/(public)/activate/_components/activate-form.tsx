"use client";

import { CheckCircle2, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { useActionState } from "react";
import { PasswordField } from "@/components/auth/password-field";
import { Alert, Button, Input, Label } from "@/components/ui";
import { type AuthCopy } from "@/content/auth/copy";
import { type Locale } from "@/i18n";
import { activateAccountAction, type AuthActionState } from "@/modules/auth";

const initialState: AuthActionState = { status: "idle" };

export interface ActivateFormProps {
  locale: Locale;
  copy: AuthCopy;
  initialToken?: string;
}

export function ActivateForm({ locale, copy, initialToken }: ActivateFormProps) {
  const [state, formAction, pending] = useActionState(activateAccountAction, initialState);

  if (state.status === "success") {
    return (
      <div className="flex flex-col items-start gap-4 text-start">
        <Alert variant="success" title={copy.activate.successTitle}>
          {copy.activate.successBody}
        </Alert>
        <Button asChild variant="primary" className="w-full">
          <Link href={`/${locale}/login`}>{copy.common.goToLogin}</Link>
        </Button>
      </div>
    );
  }

  return (
    <form action={formAction} className="flex flex-col gap-4">
      {state.status === "error" && state.errorCode ? (
        <Alert variant="danger">{copy.errors[state.errorCode]}</Alert>
      ) : null}

      <div className="flex flex-col gap-1.5 text-start">
        <Label htmlFor="activate-token" required>
          {copy.common.tokenLabel}
        </Label>
        <Input
          id="activate-token"
          name="token"
          type="text"
          defaultValue={initialToken ?? ""}
          placeholder={copy.common.tokenPlaceholder}
          required
          error={Boolean(state.fieldErrors?.token)}
        />
      </div>

      <PasswordField
        id="activate-password"
        name="password"
        label={copy.common.passwordLabel}
        placeholder={copy.common.passwordPlaceholder}
        autoComplete="new-password"
        showLabel={copy.common.showPassword}
        hideLabel={copy.common.hidePassword}
        hint={copy.common.passwordPolicyHint}
        {...(state.fieldErrors?.password?.[0] ? { error: state.fieldErrors.password[0] } : {})}
      />

      <PasswordField
        id="activate-confirm"
        name="confirmPassword"
        label={copy.common.confirmPasswordLabel}
        placeholder={copy.common.confirmPasswordPlaceholder}
        autoComplete="new-password"
        showLabel={copy.common.showPassword}
        hideLabel={copy.common.hidePassword}
        {...(state.fieldErrors?.confirmPassword?.[0]
          ? { error: state.fieldErrors.confirmPassword[0] }
          : {})}
      />

      <Button
        type="submit"
        variant="primary"
        size="lg"
        loading={pending}
        leadingIcon={
          pending ? (
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
          ) : (
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
          )
        }
        className="mt-1 w-full"
      >
        {pending ? copy.activate.submitting : copy.activate.submit}
      </Button>
    </form>
  );
}

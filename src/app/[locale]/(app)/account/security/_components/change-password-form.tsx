"use client";

import { ShieldCheck } from "lucide-react";
import { useActionState } from "react";
import { PasswordField } from "@/components/auth/password-field";
import { Alert, Button } from "@/components/ui";
import { type AuthCopy } from "@/content/auth/copy";
import { type Locale } from "@/i18n";
import { changePasswordAction, type AuthActionState } from "@/modules/auth";

const initialState: AuthActionState = { status: "idle" };

export interface ChangePasswordFormProps {
  locale: Locale;
  copy: AuthCopy;
}

export function ChangePasswordForm({ locale, copy }: ChangePasswordFormProps) {
  const [state, formAction, pending] = useActionState(changePasswordAction, initialState);

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <input type="hidden" name="locale" value={locale} />

      {state.status === "success" ? (
        <Alert variant="success" title={copy.security.successTitle}>
          {copy.security.successBody}
        </Alert>
      ) : null}

      {state.status === "error" && state.errorCode ? (
        <Alert variant="danger">{copy.errors[state.errorCode]}</Alert>
      ) : null}

      <PasswordField
        id="current-password"
        name="currentPassword"
        label={copy.security.currentPasswordLabel}
        placeholder={copy.common.passwordPlaceholder}
        autoComplete="current-password"
        showLabel={copy.common.showPassword}
        hideLabel={copy.common.hidePassword}
        {...(state.fieldErrors?.currentPassword?.[0]
          ? { error: state.fieldErrors.currentPassword[0] }
          : {})}
      />

      <PasswordField
        id="new-password"
        name="newPassword"
        label={copy.security.newPasswordLabel}
        placeholder={copy.common.passwordPlaceholder}
        autoComplete="new-password"
        showLabel={copy.common.showPassword}
        hideLabel={copy.common.hidePassword}
        hint={copy.common.passwordPolicyHint}
        {...(state.fieldErrors?.newPassword?.[0]
          ? { error: state.fieldErrors.newPassword[0] }
          : {})}
      />

      <PasswordField
        id="confirm-new-password"
        name="confirmNewPassword"
        label={copy.security.confirmNewPasswordLabel}
        placeholder={copy.common.confirmPasswordPlaceholder}
        autoComplete="new-password"
        showLabel={copy.common.showPassword}
        hideLabel={copy.common.hidePassword}
        {...(state.fieldErrors?.confirmNewPassword?.[0]
          ? { error: state.fieldErrors.confirmNewPassword[0] }
          : {})}
      />

      <Button
        type="submit"
        variant="primary"
        size="lg"
        loading={pending}
        leadingIcon={<ShieldCheck className="h-4 w-4" aria-hidden="true" />}
        className="mt-1 w-full sm:w-fit"
      >
        {pending ? copy.security.submitting : copy.security.submit}
      </Button>
    </form>
  );
}

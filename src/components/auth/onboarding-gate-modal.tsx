"use client";

import { CheckCircle2, KeyRound, Send, ShieldAlert } from "lucide-react";
import { useRouter } from "next/navigation";
import { useActionState, useEffect } from "react";
import { MemberTelegramLinkControls } from "@/app/[locale]/(app)/workspace/notifications/_components/member-telegram-forms";
import { Alert, Button, Input, Label } from "@/components/ui";
import { type Locale } from "@/i18n";
import { type AuthActionState, changePasswordAction } from "@/modules/auth";

interface OnboardingGateModalProps {
  locale: Locale;
  displayName: string;
  mustChangePassword: boolean;
  telegramLinked: boolean;
  botUsername: string | null;
}

const INITIAL_AUTH_STATE: AuthActionState = { status: "idle" };

export function OnboardingGateModal({
  locale,
  displayName,
  mustChangePassword,
  telegramLinked,
  botUsername,
}: OnboardingGateModalProps) {
  const isAr = locale === "ar";
  const router = useRouter();
  const [pwState, pwAction, pwPending] = useActionState(changePasswordAction, INITIAL_AUTH_STATE);

  useEffect(() => {
    if (pwState.status === "success") {
      router.refresh();
    }
  }, [pwState.status, router]);

  if (!mustChangePassword && telegramLinked) {
    return null;
  }

  const activeStep: 1 | 2 = mustChangePassword ? 1 : 2;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="onboarding-gate-title"
      className="bg-brand-primary/80 fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-sm"
    >
      <div className="bg-bg-surface border-border w-full max-w-lg overflow-hidden rounded-2xl border shadow-2xl">
        {/* Header */}
        <div className="bg-brand-primary text-text-inverse px-6 py-5">
          <div className="flex items-center gap-2.5">
            <ShieldAlert className="text-brand-accent h-5 w-5 shrink-0" aria-hidden="true" />
            <h2 id="onboarding-gate-title" className="text-lg font-bold">
              {isAr ? "إعداد الحساب الإلزامي" : "Mandatory Account Setup"}
            </h2>
          </div>
          <p className="text-text-inverse/80 mt-1 text-sm">
            {isAr
              ? `مرحباً ${displayName}، يرجى إكمال الخطوتين التاليتين للمتابعة إلى المنصة.`
              : `Welcome ${displayName}. Please complete both steps below before accessing the platform.`}
          </p>

          {/* Step indicators */}
          <div className="mt-4 grid grid-cols-2 gap-2 text-xs font-medium">
            <div
              className={`flex items-center gap-2 rounded-lg px-3 py-2 ${
                activeStep === 1
                  ? "bg-brand-accent/20 text-text-inverse ring-brand-accent ring-1"
                  : "bg-emerald-500/20 text-emerald-200"
              }`}
            >
              {!mustChangePassword ? (
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-300" aria-hidden="true" />
              ) : (
                <KeyRound className="h-4 w-4 shrink-0" aria-hidden="true" />
              )}
              <span>{isAr ? "1. تغيير كلمة المرور" : "1. Change Password"}</span>
            </div>
            <div
              className={`flex items-center gap-2 rounded-lg px-3 py-2 ${
                activeStep === 2
                  ? "bg-brand-accent/20 text-text-inverse ring-brand-accent ring-1"
                  : "text-text-inverse/60 bg-white/10"
              }`}
            >
              {telegramLinked ? (
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-300" aria-hidden="true" />
              ) : (
                <Send className="h-4 w-4 shrink-0" aria-hidden="true" />
              )}
              <span>{isAr ? "2. ربط تيليجرام" : "2. Connect Telegram"}</span>
            </div>
          </div>
        </div>

        {/* Body */}
        <div className="p-6">
          {activeStep === 1 ? (
            <form action={pwAction} className="space-y-4">
              <input type="hidden" name="locale" value={locale} />
              <Alert variant="info">
                {isAr
                  ? "يجب تغيير كلمة المرور المؤقتة فوراً قبل استخدام حسابك."
                  : "You must replace your temporary password immediately before using your account."}
              </Alert>

              {pwState.status === "error" && (
                <Alert variant="danger">
                  {pwState.errorCode === "INVALID_CURRENT_PASSWORD"
                    ? isAr
                      ? "كلمة المرور الحالية غير صحيحة."
                      : "Current password is incorrect."
                    : isAr
                      ? "تحقق من كلمة المرور الجديدة وتطابقها (8 أحرف على الأقل مع أحرف وأرقام)."
                      : "Please check your new password and confirmation (at least 8 characters with letters and numbers)."}
                </Alert>
              )}

              <div>
                <Label htmlFor="gate-current-pw" required>
                  {isAr ? "كلمة المرور الحالية" : "Current Password"}
                </Label>
                <Input
                  id="gate-current-pw"
                  name="currentPassword"
                  type="password"
                  required
                  autoComplete="current-password"
                  className="mt-1"
                />
              </div>

              <div>
                <Label htmlFor="gate-new-pw" required>
                  {isAr ? "كلمة المرور الجديدة" : "New Password"}
                </Label>
                <Input
                  id="gate-new-pw"
                  name="newPassword"
                  type="password"
                  required
                  minLength={8}
                  autoComplete="new-password"
                  className="mt-1"
                />
              </div>

              <div>
                <Label htmlFor="gate-confirm-pw" required>
                  {isAr ? "تأكيد كلمة المرور الجديدة" : "Confirm New Password"}
                </Label>
                <Input
                  id="gate-confirm-pw"
                  name="confirmNewPassword"
                  type="password"
                  required
                  minLength={8}
                  autoComplete="new-password"
                  className="mt-1"
                />
              </div>

              <Button type="submit" disabled={pwPending} className="w-full">
                {pwPending
                  ? isAr
                    ? "جاري الحفظ..."
                    : "Updating Password..."
                  : isAr
                    ? "تحديث كلمة المرور والمتابعة"
                    : "Update Password & Continue"}
              </Button>
            </form>
          ) : (
            <div className="space-y-4">
              <Alert variant="info">
                {isAr
                  ? "الخطوة الأخيرة: قم بربط حساب تيليجرام الخاص بك لتفعيل حسابك واستلام الإشعارات."
                  : "Final step: Connect your Telegram account to complete onboarding and receive notifications."}
              </Alert>

              <MemberTelegramLinkControls
                locale={locale}
                isLinked={telegramLinked}
                botUsername={botUsername}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

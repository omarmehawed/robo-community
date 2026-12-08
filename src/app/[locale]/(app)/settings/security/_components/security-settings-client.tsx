"use client";

import { KeyRound, LogOut, Monitor, ShieldAlert } from "lucide-react";
import { useActionState, useState } from "react";
import {
  Alert,
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  Label,
} from "@/components/ui";
import { type Locale } from "@/i18n";
import { revokeOwnSessionAction, type AccountActionState } from "@/modules/account";
import { type OwnSessionSummary } from "@/modules/account-server";
import { changePasswordAction, type AuthActionState } from "@/modules/auth";

const INITIAL_AUTH_STATE: AuthActionState = { status: "idle" };
const INITIAL_ACCOUNT_STATE: AccountActionState = { status: "idle" };

function computePasswordStrength(password: string): {
  score: number;
  labelEn: string;
  labelAr: string;
} {
  let score = 0;
  if (password.length >= 12) score += 1;
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score += 1;
  if (/[0-9]/.test(password)) score += 1;
  if (/[^a-zA-Z0-9]/.test(password)) score += 1;

  if (score <= 1) return { score, labelEn: "Weak", labelAr: "ضعيفة" };
  if (score === 2) return { score, labelEn: "Fair", labelAr: "متوسطة" };
  if (score === 3) return { score, labelEn: "Good", labelAr: "جيدة" };
  return { score, labelEn: "Strong", labelAr: "قوية" };
}

export function SecuritySettingsClient({
  locale,
  mustChangePassword,
  passwordChangedAt,
  sessions,
}: {
  locale: Locale;
  mustChangePassword: boolean;
  passwordChangedAt: Date | null;
  sessions: OwnSessionSummary[];
}) {
  const isAr = locale === "ar";
  const [newPwd, setNewPwd] = useState("");
  const [pwdState, pwdAction, pwdPending] = useActionState(
    changePasswordAction,
    INITIAL_AUTH_STATE,
  );
  const [sessState, sessAction, sessPending] = useActionState(
    revokeOwnSessionAction,
    INITIAL_ACCOUNT_STATE,
  );

  const strength = computePasswordStrength(newPwd);

  return (
    <div className="flex flex-col gap-6">
      {mustChangePassword ? (
        <Alert variant="warning">
          <ShieldAlert className="me-2 inline h-4 w-4" aria-hidden="true" />
          {isAr
            ? "يجب عليك تحديث كلمة المرور قبل متابعة استخدام المنصة."
            : "An administrator requires you to update your password before continuing."}
        </Alert>
      ) : null}

      {/* Side-by-Side Layout: Change Password next to Scrollable Active Sessions */}
      <div className="grid gap-6 lg:grid-cols-2 lg:items-start">
        {/* Left Card: Change Password */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <KeyRound className="text-brand-accent h-4 w-4" aria-hidden="true" />
              {isAr ? "تغيير كلمة المرور" : "Change Password"}
            </CardTitle>
            <CardDescription>
              {isAr
                ? "يتم تدوير جلستك الحالية وإنهاء جميع الجلسات الأخرى تلقائياً عند تغيير كلمة المرور."
                : "Changing your password rotates your current session and revokes all other active sessions."}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {pwdState.status === "success" ? (
              <Alert variant="success" className="mb-4">
                {isAr
                  ? "تم تحديث كلمة المرور بنجاح وإنهاء جميع الجلسات الأخرى."
                  : "Password updated successfully and all other sessions were signed out."}
              </Alert>
            ) : null}
            {pwdState.status === "error" ? (
              <Alert variant="danger" className="mb-4">
                {pwdState.errorCode === "INVALID_CURRENT_PASSWORD"
                  ? isAr
                    ? "كلمة المرور الحالية غير صحيحة."
                    : "Current password is incorrect."
                  : pwdState.fieldErrors
                    ? Object.values(pwdState.fieldErrors).flat().join(" ")
                    : isAr
                      ? "تعذر تحديث كلمة المرور. يرجى التحقق من البيانات."
                      : "Unable to update password. Please verify your entries."}
              </Alert>
            ) : null}

            <form action={pwdAction} className="grid gap-4">
              <input type="hidden" name="locale" value={locale} />

              <div>
                <Label htmlFor="sec-current">
                  {isAr ? "كلمة المرور الحالية *" : "Current Password *"}
                </Label>
                <Input
                  id="sec-current"
                  name="currentPassword"
                  type="password"
                  required
                  autoComplete="current-password"
                  className="mt-1"
                />
              </div>

              <div>
                <Label htmlFor="sec-new">{isAr ? "كلمة المرور الجديدة *" : "New Password *"}</Label>
                <Input
                  id="sec-new"
                  name="newPassword"
                  type="password"
                  required
                  minLength={12}
                  value={newPwd}
                  onChange={(e) => setNewPwd(e.target.value)}
                  autoComplete="new-password"
                  className="mt-1"
                />
                {newPwd.length > 0 ? (
                  <div className="mt-2 flex items-center gap-2">
                    <div className="flex flex-1 gap-1">
                      {[1, 2, 3, 4].map((step) => (
                        <span
                          key={step}
                          className={`h-1.5 flex-1 rounded-full ${
                            strength.score >= step
                              ? strength.score >= 4
                                ? "bg-success"
                                : strength.score >= 3
                                  ? "bg-brand-accent"
                                  : "bg-warning"
                              : "bg-border"
                          }`}
                        />
                      ))}
                    </div>
                    <span className="text-text-secondary text-xs font-medium">
                      {isAr ? strength.labelAr : strength.labelEn}
                    </span>
                  </div>
                ) : null}
                <p className="text-muted-foreground mt-1 text-xs">
                  {isAr
                    ? "12 حرفاً على الأقل تشمل حرفاً كبيراً وصغيراً ورقماً ورمزاً خاصاً."
                    : "Minimum 12 characters with uppercase, lowercase, number, and special character."}
                </p>
              </div>

              <div>
                <Label htmlFor="sec-confirm">
                  {isAr ? "تأكيد كلمة المرور الجديدة *" : "Confirm New Password *"}
                </Label>
                <Input
                  id="sec-confirm"
                  name="confirmNewPassword"
                  type="password"
                  required
                  minLength={12}
                  autoComplete="new-password"
                  className="mt-1"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <span className="text-muted-foreground text-xs">
                  {passwordChangedAt
                    ? `${isAr ? "آخر تغيير:" : "Last changed:"} ${new Date(passwordChangedAt).toLocaleDateString(isAr ? "ar-EG" : "en-US")}`
                    : ""}
                </span>
                <Button type="submit" disabled={pwdPending}>
                  {pwdPending
                    ? isAr
                      ? "جارٍ التحديث..."
                      : "Updating..."
                    : isAr
                      ? "تحديث كلمة المرور"
                      : "Update Password"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        {/* Right Card: Scrollable Active Sessions (max 7 visible at a time) + Log Out All Devices */}
        <Card>
          <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-2">
            <div>
              <CardTitle className="flex items-center gap-2 text-base">
                <Monitor className="text-brand-accent h-4 w-4" aria-hidden="true" />
                {isAr
                  ? `الجلسات النشطة (${sessions.length})`
                  : `Active Sessions (${sessions.length})`}
              </CardTitle>
              <CardDescription>
                {isAr
                  ? "يعرض حتى 7 جلسات في المرة مع إمكانية التمرير لباقي الجلسات."
                  : "Scroll inside this card to view all active sessions (up to 7 visible at once)."}
              </CardDescription>
            </div>

            <form action={sessAction}>
              <input type="hidden" name="locale" value={locale} />
              <input type="hidden" name="sessionId" value="ALL_DEVICES" />
              <Button type="submit" size="sm" variant="destructive" disabled={sessPending}>
                <LogOut className="me-1.5 h-3.5 w-3.5" aria-hidden="true" />
                {isAr ? "تسجيل الخروج من كل الأجهزة" : "Log Out All Devices"}
              </Button>
            </form>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            {sessState.status !== "idle" && sessState.message ? (
              <Alert variant={sessState.status === "success" ? "success" : "danger"}>
                {sessState.message}
              </Alert>
            ) : null}

            {/* Scrollable container sized to display at most 7 compact session rows (~62px each = 434px) */}
            <div className="divide-border-subtle border-border-subtle max-h-[434px] divide-y overflow-y-auto rounded-lg border">
              {sessions.length === 0 ? (
                <p className="text-muted-foreground p-6 text-center text-xs">
                  {isAr ? "لا توجد جلسات نشطة." : "No active sessions."}
                </p>
              ) : (
                sessions.map((s) => (
                  <div
                    key={s.id}
                    className="bg-surface hover:bg-surface-secondary flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs transition-colors"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-text-primary truncate font-medium">
                          {s.parsedUa.summary ?? (isAr ? "غير متاح" : "Unavailable")}
                        </span>
                        {s.isCurrent ? (
                          <Badge variant="success">{isAr ? "الحالية" : "Current"}</Badge>
                        ) : null}
                      </div>
                      <div className="text-muted-foreground mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px]">
                        <span className="font-mono">{s.ipAddress ?? "—"}</span>
                        <span>·</span>
                        <span>
                          {isAr ? "آخر نشاط:" : "Active:"}{" "}
                          {new Date(s.lastSeenAt).toLocaleString(isAr ? "ar-EG" : "en-US")}
                        </span>
                      </div>
                    </div>

                    <div className="shrink-0">
                      {s.isCurrent ? (
                        <span className="text-muted-foreground text-[11px]">
                          {isAr ? "هذا الجهاز" : "This device"}
                        </span>
                      ) : (
                        <form action={sessAction}>
                          <input type="hidden" name="locale" value={locale} />
                          <input type="hidden" name="sessionId" value={s.id} />
                          <Button type="submit" size="sm" variant="ghost" disabled={sessPending}>
                            {isAr ? "إنهاء" : "Revoke"}
                          </Button>
                        </form>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

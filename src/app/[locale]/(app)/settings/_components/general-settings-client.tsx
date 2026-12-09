"use client";

import { AlertTriangle } from "lucide-react";
import { useActionState, useState } from "react";
import {
  Alert,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  Input,
  Label,
} from "@/components/ui";
import { type Locale } from "@/i18n";
import {
  deactivateOwnAccountAction,
  updateOwnPreferencesAction,
  type AccountActionState,
} from "@/modules/account";
import { type OwnAccountSettingsData } from "@/modules/account-server";

const INITIAL_STATE: AccountActionState = { status: "idle" };

const COMMON_TIMEZONES = [
  "Africa/Cairo",
  "UTC",
  "Asia/Riyadh",
  "Asia/Dubai",
  "Europe/London",
  "Europe/Berlin",
  "America/New_York",
];

export function GeneralSettingsClient({
  locale,
  preferences,
  isSuperAdmin,
}: {
  locale: Locale;
  preferences: OwnAccountSettingsData["preferences"];
  isSuperAdmin: boolean;
}) {
  const isAr = locale === "ar";
  const [deactivateOpen, setDeactivateOpen] = useState(false);

  const [prefState, prefAction, prefPending] = useActionState(
    updateOwnPreferencesAction,
    INITIAL_STATE,
  );
  const [deactState, deactAction, deactPending] = useActionState(
    deactivateOwnAccountAction,
    INITIAL_STATE,
  );

  return (
    <div className="flex flex-col gap-6">
      {/* Preferences Form */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            {isAr ? "تفضيلات اللغة والمنطقة الزمنية" : "Language, Timezone & Format Preferences"}
          </CardTitle>
          <CardDescription>
            {isAr
              ? "تحكّم في اللغة المفضلة، المنطقة الزمنية، وتنسيق التاريخ والوقت."
              : "Configure your preferred language, timezone, and date/time display formats."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {prefState.status !== "idle" && prefState.message ? (
            <Alert variant={prefState.status === "success" ? "success" : "danger"} className="mb-4">
              {prefState.message}
            </Alert>
          ) : null}

          <form action={prefAction} className="grid gap-5">
            <input type="hidden" name="locale" value={locale} />

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="pref-locale">{isAr ? "اللغة المفضلة" : "Preferred Language"}</Label>
                <select
                  id="pref-locale"
                  name="preferredLocale"
                  defaultValue={preferences.locale}
                  className="border-border bg-surface text-text-primary mt-1 flex h-10 w-full rounded-md border px-3 text-sm"
                >
                  <option value="en">English (LTR)</option>
                  <option value="ar">العربية (RTL)</option>
                </select>
              </div>

              <div>
                <Label htmlFor="pref-timezone">{isAr ? "المنطقة الزمنية" : "Timezone"}</Label>
                <select
                  id="pref-timezone"
                  name="timezone"
                  defaultValue={preferences.timezone}
                  className="border-border bg-surface text-text-primary mt-1 flex h-10 w-full rounded-md border px-3 text-sm"
                >
                  {COMMON_TIMEZONES.map((tz) => (
                    <option key={tz} value={tz}>
                      {tz}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="pref-dateFormat">{isAr ? "تنسيق التاريخ" : "Date Format"}</Label>
                <select
                  id="pref-dateFormat"
                  name="dateFormat"
                  defaultValue={preferences.dateFormat}
                  className="border-border bg-surface text-text-primary mt-1 flex h-10 w-full rounded-md border px-3 text-sm"
                >
                  <option value="DD_MM_YYYY">DD/MM/YYYY</option>
                  <option value="MM_DD_YYYY">MM/DD/YYYY</option>
                </select>
              </div>

              <div>
                <Label htmlFor="pref-timeFormat">{isAr ? "تنسيق الوقت" : "Time Format"}</Label>
                <select
                  id="pref-timeFormat"
                  name="timeFormat"
                  defaultValue={preferences.timeFormat}
                  className="border-border bg-surface text-text-primary mt-1 flex h-10 w-full rounded-md border px-3 text-sm"
                >
                  <option value="H12">{isAr ? "12 ساعة (ص/م)" : "12-hour (AM/PM)"}</option>
                  <option value="H24">{isAr ? "24 ساعة" : "24-hour"}</option>
                </select>
              </div>
            </div>

            <div className="flex justify-end">
              <Button type="submit" disabled={prefPending}>
                {prefPending
                  ? isAr
                    ? "جارٍ الحفظ..."
                    : "Saving..."
                  : isAr
                    ? "حفظ التفضيلات"
                    : "Save Preferences"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Controlled Account Deactivation (Soft Freeze) */}
      <Card className="border-danger/30">
        <CardHeader>
          <CardTitle className="text-danger flex items-center gap-2 text-base">
            <AlertTriangle className="h-4 w-4" aria-hidden="true" />
            {isAr ? "تعطيل الحساب (تجميد آمن)" : "Account Deactivation (Controlled Freeze)"}
          </CardTitle>
          <CardDescription>
            {isAr
              ? "يجمّد هذا الإجراء حسابك ويسجّل خروجك من جميع الجلسات مع الاحتفاظ الكامل بسجلات العضوية والنقاط والإنجازات وسجلات التدقيق. لا يوجد حذف نهائي للبيانات."
              : "Freezes your account and signs out all sessions while preserving your membership history, points, achievements, and audit records. No irreversible hard deletion occurs."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isSuperAdmin ? (
            <Alert variant="warning">
              {isAr
                ? "لا يمكن لحسابات SUPER_ADMIN تعطيل نفسها ذاتياً لحماية إدارة النظام."
                : "SUPER_ADMIN accounts cannot self-deactivate to protect platform governance."}
            </Alert>
          ) : (
            <Dialog open={deactivateOpen} onOpenChange={setDeactivateOpen}>
              <DialogTrigger asChild>
                <Button
                  type="button"
                  variant="outline"
                  className="border-danger/50 text-danger hover:bg-danger-subtle"
                >
                  {isAr ? "تعطيل حسابي..." : "Deactivate My Account..."}
                </Button>
              </DialogTrigger>
              <DialogContent size="md">
                <DialogHeader>
                  <DialogTitle>
                    {isAr ? "تأكيد تعطيل الحساب" : "Confirm Account Deactivation"}
                  </DialogTitle>
                  <DialogDescription>
                    {isAr
                      ? "أدخل كلمة المرور الحالية واكتب DEACTIVATE لتجميد حسابك فوراً."
                      : 'Verify your current password and type "DEACTIVATE" to freeze your account immediately.'}
                  </DialogDescription>
                </DialogHeader>

                {deactState.status === "error" && deactState.message ? (
                  <Alert variant="danger">{deactState.message}</Alert>
                ) : null}

                <form action={deactAction} className="grid gap-3">
                  <input type="hidden" name="locale" value={locale} />
                  <div>
                    <Label htmlFor="deact-password">
                      {isAr ? "كلمة المرور الحالية *" : "Current Password *"}
                    </Label>
                    <Input
                      id="deact-password"
                      name="currentPassword"
                      type="password"
                      required
                      className="mt-1"
                    />
                  </div>
                  <div>
                    <Label htmlFor="deact-confirm">
                      {isAr ? 'اكتب "DEACTIVATE" للتأكيد *' : 'Type "DEACTIVATE" to confirm *'}
                    </Label>
                    <Input
                      id="deact-confirm"
                      name="confirmation"
                      required
                      placeholder="DEACTIVATE"
                      className="mt-1 font-mono"
                    />
                  </div>
                  <DialogFooter className="mt-2">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setDeactivateOpen(false)}
                    >
                      {isAr ? "إلغاء" : "Cancel"}
                    </Button>
                    <Button type="submit" variant="destructive" disabled={deactPending}>
                      {deactPending
                        ? isAr
                          ? "جارٍ التعطيل..."
                          : "Deactivating..."
                        : isAr
                          ? "تأكيد التجميد"
                          : "Confirm Deactivation"}
                    </Button>
                  </DialogFooter>
                </form>
              </DialogContent>
            </Dialog>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

"use client";

import { AlertTriangle, Download } from "lucide-react";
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
  recentExports,
}: {
  locale: Locale;
  preferences: OwnAccountSettingsData["preferences"];
  isSuperAdmin: boolean;
  recentExports: OwnAccountSettingsData["recentExports"];
}) {
  const isAr = locale === "ar";
  const [exporting, setExporting] = useState(false);
  const [deactivateOpen, setDeactivateOpen] = useState(false);

  const [prefState, prefAction, prefPending] = useActionState(
    updateOwnPreferencesAction,
    INITIAL_STATE,
  );
  const [deactState, deactAction, deactPending] = useActionState(
    deactivateOwnAccountAction,
    INITIAL_STATE,
  );

  async function handleDownloadExport() {
    setExporting(true);
    try {
      const res = await fetch("/api/account/export", { method: "GET" });
      if (!res.ok) return;
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `robo-my-data-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } finally {
      setExporting(false);
    }
  }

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

      {/* Personal Data Export */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            {isAr ? "تصدير بياناتي (JSON)" : "Export My Data (JSON)"}
          </CardTitle>
          <CardDescription>
            {isAr
              ? "تنزيل نسخة منظمة من بيانات ملفك الشخصي وتفضيلاتك وسجل عضويتك ونقاطك وإنجازاتك (بدون كلمات مرور أو رموز سرية)."
              : "Download a structured JSON copy of your own profile, preferences, membership history, points, and achievements (excludes passwords, tokens, and internal secrets)."}
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={handleDownloadExport}
              disabled={exporting}
            >
              <Download className="me-1.5 h-4 w-4" aria-hidden="true" />
              {exporting
                ? isAr
                  ? "جارٍ تجهيز الملف..."
                  : "Preparing Export..."
                : isAr
                  ? "تنزيل بياناتي (JSON)"
                  : "Download My Data (JSON)"}
            </Button>
            {recentExports.length > 0 ? (
              <span className="text-muted-foreground text-xs">
                {isAr ? "آخر تصدير:" : "Last export:"}{" "}
                {new Date(recentExports[0]!.createdAt).toLocaleString(isAr ? "ar-EG" : "en-US")}
              </span>
            ) : null}
          </div>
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

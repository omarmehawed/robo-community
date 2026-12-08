"use client";

import { Bell, Mail, Send, Smartphone } from "lucide-react";
import Link from "next/link";
import { useActionState } from "react";
import {
  Alert,
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui";
import { type Locale } from "@/i18n";
import {
  IN_APP_NOTIFICATION_CATEGORIES,
  updateOwnNotificationPrefsAction,
  type AccountActionState,
  type InAppNotificationPreferences,
} from "@/modules/account";

const INITIAL_STATE: AccountActionState = { status: "idle" };

export function NotificationPrefsClient({
  locale,
  inAppNotifications,
}: {
  locale: Locale;
  inAppNotifications: InAppNotificationPreferences;
}) {
  const isAr = locale === "ar";
  const [state, formAction, pending] = useActionState(
    updateOwnNotificationPrefsAction,
    INITIAL_STATE,
  );

  return (
    <div className="flex flex-col gap-6">
      {/* Real In-App Notification Preferences */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Bell className="text-brand-accent h-4 w-4" aria-hidden="true" />
            {isAr ? "تفضيلات الإشعارات داخل المنصة" : "In-App Notification Preferences"}
          </CardTitle>
          <CardDescription>
            {isAr
              ? "تُطبَّق هذه التفضيلات مباشرة على قائمة إشعاراتك داخل مساحة العضو."
              : "These preferences actively filter which notifications appear in your workspace in-app feed."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {state.status !== "idle" && state.message ? (
            <Alert variant={state.status === "success" ? "success" : "danger"} className="mb-4">
              {state.message}
            </Alert>
          ) : null}

          <form action={formAction} className="flex flex-col gap-3">
            <input type="hidden" name="locale" value={locale} />

            {IN_APP_NOTIFICATION_CATEGORIES.map((cat) => (
              <label
                key={cat.key}
                className="border-border-default bg-surface hover:bg-surface-secondary flex cursor-pointer items-start justify-between gap-4 rounded-lg border p-3.5"
              >
                <div className="flex flex-col gap-0.5">
                  <span className="text-text-primary text-sm font-medium">
                    {isAr ? cat.labelAr : cat.labelEn}
                  </span>
                  <span className="text-text-secondary text-xs">
                    {isAr ? cat.descriptionAr : cat.descriptionEn}
                  </span>
                </div>
                <input
                  type="checkbox"
                  name={cat.key}
                  defaultChecked={inAppNotifications[cat.key]}
                  className="border-border-default accent-brand-accent mt-1 h-4 w-4 shrink-0 rounded"
                />
              </label>
            ))}

            <div className="mt-2 flex justify-end">
              <Button type="submit" disabled={pending}>
                {pending
                  ? isAr
                    ? "جارٍ الحفظ..."
                    : "Saving..."
                  : isAr
                    ? "حفظ تفضيلات الإشعارات"
                    : "Save Notification Preferences"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* External Channels: Honest Availability Status (No Fake Toggles) */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            {isAr ? "قنوات الإشعارات الخارجية" : "External Notification Channels"}
          </CardTitle>
          <CardDescription>
            {isAr
              ? "حالة توفر قنوات الإرسال الخارجية في المنصة حالياً."
              : "Current delivery channel availability on the ROBO platform."}
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-3">
          <div className="border-border-subtle bg-surface-secondary flex flex-col justify-between gap-2 rounded-lg border p-3.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-text-primary inline-flex items-center gap-1.5 text-sm font-medium">
                <Mail className="text-text-muted h-4 w-4" aria-hidden="true" />
                {isAr ? "البريد الإلكتروني" : "Email"}
              </span>
              <Badge variant="neutral">{isAr ? "غير متاح" : "Unavailable"}</Badge>
            </div>
            <p className="text-text-secondary text-xs">
              {isAr
                ? "لا توجد خدمة بريد إلكتروني مفعّلة في هذا الإصدار."
                : "Reserved — no outbound email delivery service is configured."}
            </p>
          </div>

          <div className="border-border-subtle bg-surface-secondary flex flex-col justify-between gap-2 rounded-lg border p-3.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-text-primary inline-flex items-center gap-1.5 text-sm font-medium">
                <Smartphone className="text-text-muted h-4 w-4" aria-hidden="true" />
                {isAr ? "إشعارات الدفع (Push)" : "Web Push"}
              </span>
              <Badge variant="neutral">{isAr ? "محجوز" : "Reserved"}</Badge>
            </div>
            <p className="text-text-secondary text-xs">
              {isAr
                ? "محجوز لإصدار مستقبلي بعد دعم تطبيقات الويب التقدمية."
                : "Reserved for a future release; not active in this version."}
            </p>
          </div>

          <div className="border-border-default bg-surface flex flex-col justify-between gap-2 rounded-lg border p-3.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-text-primary inline-flex items-center gap-1.5 text-sm font-medium">
                <Send className="text-brand-accent h-4 w-4" aria-hidden="true" />
                Telegram
              </span>
              <Badge variant="info">{isAr ? "متاح" : "Available"}</Badge>
            </div>
            <p className="text-text-secondary text-xs">
              {isAr
                ? "أدِر ربط حساب تيليجرام من صفحة الإشعارات."
                : "Manage your Telegram link on the Workspace Notifications page."}
            </p>
            <Button asChild size="sm" variant="outline" className="mt-1">
              <Link href={`/${locale}/workspace/notifications`}>
                {isAr ? "إدارة تيليجرام" : "Manage Telegram"}
              </Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

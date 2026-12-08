import { type Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { isSupportedLocale } from "@/i18n";
import { getOwnAccountSettings } from "@/modules/account-server";
import { getCurrentAuthContext } from "@/modules/auth-server";
import { NotificationPrefsClient } from "./_components/notification-prefs-client";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) return {};
  return {
    title: locale === "ar" ? "تفضيلات الإشعارات — روبو" : "Notification Preferences — ROBO",
    robots: { index: false, follow: false },
  };
}

export default async function SettingsNotificationsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) notFound();

  const authCtx = await getCurrentAuthContext();
  if (!authCtx) redirect(`/${locale}/login?next=/${locale}/settings/notifications`);

  const data = await getOwnAccountSettings(authCtx);

  return (
    <NotificationPrefsClient
      locale={locale}
      inAppNotifications={data.preferences.inAppNotifications}
    />
  );
}

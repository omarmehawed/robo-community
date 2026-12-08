import { notFound, redirect } from "next/navigation";
import { isSupportedLocale } from "@/i18n";

export const dynamic = "force-dynamic";

export default async function LegacyNotificationMessagesDetailRedirect({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}) {
  const { locale, id } = await params;
  if (!isSupportedLocale(locale)) notFound();
  redirect(`/${locale}/admin/telegram/notification-messages/${id}`);
}

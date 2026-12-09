import { ExternalLink } from "lucide-react";
import { type Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { PageHeader } from "@/components/shared";
import { Badge, Button, Card, CardContent, CardHeader, CardTitle } from "@/components/ui";
import { isSupportedLocale } from "@/i18n";
import { getCurrentAuthContext } from "@/modules/auth-server";
import { listOwnPersistentInAppNotifications } from "@/modules/notifications-server";
import { getMemberTelegramWorkspaceData } from "@/modules/telegram-server";
import { MemberTelegramLinkControls } from "./_components/member-telegram-forms";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) return {};
  return {
    title: locale === "ar" ? "الإشعارات وتيليجرام — روبو" : "Notifications & Telegram — ROBO",
    robots: { index: false, follow: false },
  };
}

export default async function MemberNotificationsPage({ params }: PageProps) {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) notFound();
  const isAr = locale === "ar";

  const authCtx = await getCurrentAuthContext();
  if (!authCtx) redirect(`/${locale}/login?next=/${locale}/workspace/notifications`);

  const [telegramData, notifData] = await Promise.all([
    getMemberTelegramWorkspaceData(authCtx),
    listOwnPersistentInAppNotifications(authCtx.userId, 50),
  ]);

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-6">
      <PageHeader
        title={isAr ? "الإشعارات وربط تيليجرام" : "Notifications & Telegram"}
        description={
          isAr
            ? "استعرض سجل إشعاراتك الرسمية داخل منصة ROBO وأدِر ربط حساب تيليجرام."
            : "Review your persistent ROBO In-App notification history and manage your Telegram bot link."
        }
        actions={
          <div className="flex items-center gap-2">
            <Button asChild variant="outline" size="sm">
              <Link href={`/${locale}/settings/notifications`}>
                {isAr ? "تفضيلات الإشعارات" : "Notification Preferences"}
              </Link>
            </Button>
            <Button asChild variant="outline" size="sm">
              <Link href={`/${locale}/workspace`}>{isAr ? "مساحة العضو" : "Workspace"}</Link>
            </Button>
          </div>
        }
      />

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-base">
            {isAr ? "سجل الإشعارات داخل المنصة" : "In-App Notification History"}
          </CardTitle>
          <Badge variant={notifData.unreadCount > 0 ? "accent" : "neutral"}>
            {notifData.unreadCount} {isAr ? "غير مقروء" : "unread"}
          </Badge>
        </CardHeader>
        <CardContent className="p-0">
          <div className="divide-border-subtle max-h-[460px] divide-y overflow-y-auto">
            {notifData.items.length === 0 ? (
              <p className="text-muted-foreground p-6 text-center text-sm">
                {isAr ? "لا توجد إشعارات مسجلة حتى الآن." : "No notifications received yet."}
              </p>
            ) : (
              notifData.items.map((item) => (
                <div
                  key={item.id}
                  className={`flex flex-col gap-1.5 px-5 py-3.5 ${
                    item.readAt ? "opacity-80" : "bg-surface-accent/25"
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-text-primary text-sm font-semibold">
                      {isAr ? item.titleAr : item.titleEn}
                    </span>
                    <div className="flex items-center gap-2">
                      <Badge variant={item.readAt ? "neutral" : "info"}>
                        {item.readAt ? (isAr ? "مقروء" : "Read") : isAr ? "جديد" : "Unread"}
                      </Badge>
                      <span className="text-muted-foreground text-xs">
                        {new Date(item.createdAt).toLocaleString(isAr ? "ar-EG" : "en-US")}
                      </span>
                    </div>
                  </div>
                  <p className="text-text-secondary text-xs whitespace-pre-wrap">
                    {isAr ? item.bodyAr : item.bodyEn}
                  </p>
                  {item.actionUrl ? (
                    <div className="pt-1">
                      <Button asChild size="sm" variant="outline">
                        <a
                          href={item.actionUrl}
                          target={item.actionUrl.startsWith("/") ? undefined : "_blank"}
                          rel={item.actionUrl.startsWith("/") ? undefined : "noopener noreferrer"}
                        >
                          <ExternalLink className="me-1 h-3 w-3" aria-hidden="true" />
                          {isAr
                            ? (item.actionLabelAr ?? item.actionLabelEn ?? "فتح الرابط")
                            : (item.actionLabelEn ?? item.actionLabelAr ?? "Open Link")}
                        </a>
                      </Button>
                    </div>
                  ) : null}
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-base">
            {isAr ? "حالة ربط تيليجرام" : "Telegram Account Link"}
          </CardTitle>
          <Badge variant={telegramData.link ? "success" : "neutral"}>
            {telegramData.link ? (isAr ? "مرتبط" : "Linked") : isAr ? "غير مرتبط" : "Not Linked"}
          </Badge>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          {telegramData.link ? (
            <p className="text-text-secondary flex flex-wrap items-center gap-2 text-sm">
              <span>{isAr ? "مرتبط بحساب تيليجرام:" : "Connected to username:"}</span>
              <Badge variant="success" className="font-mono text-xs font-semibold">
                {telegramData.link.telegramUsernameSnapshot
                  ? `@${telegramData.link.telegramUsernameSnapshot}`
                  : isAr
                    ? "حساب تيليجرام موثّق"
                    : "Verified Telegram Account"}
              </Badge>
            </p>
          ) : null}
          <MemberTelegramLinkControls
            locale={locale}
            isLinked={Boolean(telegramData.link)}
            botUsername={telegramData.botUsername}
          />
        </CardContent>
      </Card>
    </div>
  );
}

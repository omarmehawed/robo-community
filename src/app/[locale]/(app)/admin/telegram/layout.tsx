import { Lock, Send, ShieldAlert } from "lucide-react";
import { notFound, redirect } from "next/navigation";
import { type ReactNode } from "react";
import { Alert, Badge, Card, CardContent } from "@/components/ui";
import { isSupportedLocale } from "@/i18n";
import { getCurrentAuthContext } from "@/modules/auth-server";
import { hasPermission, isSuperAdmin, PERMISSIONS } from "@/modules/rbac";
import { getTelegramCenterOverview } from "@/modules/telegram-server";
import { TelegramCenterNav } from "./_components/telegram-center-nav";

export const dynamic = "force-dynamic";

export default async function AdminTelegramCenterLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) notFound();
  const isAr = locale === "ar";

  const authCtx = await getCurrentAuthContext();
  if (!authCtx) redirect(`/${locale}/login?next=/${locale}/admin/telegram`);

  const allowed =
    isSuperAdmin(authCtx) ||
    hasPermission(authCtx, PERMISSIONS.TELEGRAM_VIEW) ||
    hasPermission(authCtx, PERMISSIONS.TELEGRAM_CONFIG_VIEW) ||
    hasPermission(authCtx, PERMISSIONS.NOTIFICATION_MESSAGES_VIEW);

  if (!allowed) {
    return (
      <div className="mx-auto max-w-4xl">
        <Alert variant="danger">
          <ShieldAlert className="me-2 inline h-4 w-4" aria-hidden="true" />
          {isAr
            ? "ليست لديك صلاحية الوصول إلى مركز إدارة تيليجرام."
            : "You do not have permission to access the Telegram Management Center."}
        </Alert>
      </div>
    );
  }

  const overview = await getTelegramCenterOverview(authCtx);
  const linkedPct =
    overview.stats.activeUsersCount > 0
      ? Math.round((overview.stats.linkedAccountsCount / overview.stats.activeUsersCount) * 100)
      : 0;

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-5">
      {/* Unified Telegram Management Center Header Card */}
      <Card className="overflow-hidden">
        <CardContent className="flex flex-col gap-4 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="bg-brand-primary flex h-10 w-10 items-center justify-center rounded-xl text-white">
                <Send className="text-brand-accent h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-text-primary text-xl font-bold tracking-tight">
                    {isAr ? "مركز إدارة تيليجرام" : "Telegram Management Center"}
                  </h1>
                  {overview.bot.botUsername ? (
                    <Badge variant="neutral" className="font-mono">
                      @{overview.bot.botUsername}
                    </Badge>
                  ) : null}
                </div>
                <p className="text-muted-foreground text-xs">
                  {isAr
                    ? "سجل التسليمات، الحسابات المرتبطة، أحداث الأمان، قوالب الرسائل، وبث الإشعارات المستهدف."
                    : "Centralized deliveries log, linked accounts, security timeline, message templates, and targeted broadcasts."}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Badge variant={overview.bot.integrationEnabled ? "success" : "warning"}>
                {overview.bot.integrationEnabled
                  ? isAr
                    ? "البوت مفعّل"
                    : "Operational"
                  : overview.bot.connectionStatus}
              </Badge>
              <Badge variant="info">
                <Lock className="me-1 h-3 w-3" aria-hidden="true" />
                {isAr ? "الرمز السري محمي على الخادم" : "Server-Side Secret"}
              </Badge>
            </div>
          </div>

          {/* KPI Strip */}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="bg-surface-secondary rounded-lg p-3">
              <p className="text-muted-foreground text-[11px] font-semibold uppercase">
                {isAr ? "الحسابات المرتبطة" : "Linked Accounts"}
              </p>
              <p className="text-text-primary mt-1 text-lg font-bold">
                {overview.stats.linkedAccountsCount}{" "}
                <span className="text-muted-foreground text-xs font-normal">
                  / {overview.stats.activeUsersCount} ({linkedPct}%)
                </span>
              </p>
            </div>
            <div className="bg-surface-secondary rounded-lg p-3">
              <p className="text-muted-foreground text-[11px] font-semibold uppercase">
                {isAr ? "سجل التسليمات" : "Deliveries Logged"}
              </p>
              <p className="text-text-primary mt-1 text-lg font-bold">
                {overview.stats.deliveriesCount}
              </p>
            </div>
            <div className="bg-surface-secondary rounded-lg p-3">
              <p className="text-muted-foreground text-[11px] font-semibold uppercase">
                {isAr ? "أحداث الأمان" : "Security Events"}
              </p>
              <p className="text-text-primary mt-1 text-lg font-bold">
                {overview.stats.securityEventsCount}
              </p>
            </div>
            <div className="bg-surface-secondary rounded-lg p-3">
              <p className="text-muted-foreground text-[11px] font-semibold uppercase">
                {isAr ? "قوالب النظام" : "System Templates"}
              </p>
              <p className="text-text-primary mt-1 text-lg font-bold">
                {overview.stats.templatesCount}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      <TelegramCenterNav locale={locale} stats={overview.stats} />

      <div>{children}</div>
    </div>
  );
}

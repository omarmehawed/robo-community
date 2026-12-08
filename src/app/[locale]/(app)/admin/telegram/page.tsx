import { Send, ShieldAlert } from "lucide-react";
import { type Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Grid } from "@/components/layouts";
import { PageHeader } from "@/components/shared";
import { Alert, Badge, Card, CardContent, CardHeader, CardTitle } from "@/components/ui";
import { formatDate, isSupportedLocale } from "@/i18n";
import { getCurrentAuthContext } from "@/modules/auth-server";
import { hasPermission, PERMISSIONS } from "@/modules/rbac";
import { getAdminTelegramDashboardData } from "@/modules/telegram-server";
import {
  AdminTestMessageDialog,
  BotCredentialsForm,
  HealthAndWebhookControls,
  MessageTemplateDialog,
  RegisterDestinationDialog,
  RetryDeliveryButton,
} from "./_components/telegram-forms";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) return {};
  return {
    title: locale === "ar" ? "تكامل تيليجرام — إدارة روبو" : "Telegram Communication — ROBO Admin",
    robots: { index: false, follow: false },
  };
}

export default async function AdminTelegramPage({ params }: PageProps) {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) notFound();
  const isAr = locale === "ar";

  const authCtx = await getCurrentAuthContext();
  if (!authCtx) redirect(`/${locale}/login?next=/${locale}/admin/telegram`);

  if (!hasPermission(authCtx, PERMISSIONS.TELEGRAM_CONFIG_VIEW)) {
    return (
      <div className="mx-auto max-w-4xl">
        <Alert variant="danger">
          <ShieldAlert className="me-2 inline h-4 w-4" aria-hidden="true" />
          {isAr
            ? "لا تملك صلاحية عرض وحدة تكامل تيليجرام."
            : "You do not have permission to view Telegram Integration."}
        </Alert>
      </div>
    );
  }

  const data = await getAdminTelegramDashboardData(authCtx);
  const canCreds = hasPermission(authCtx, PERMISSIONS.TELEGRAM_CREDENTIALS_MANAGE);
  const canTest = hasPermission(authCtx, PERMISSIONS.TELEGRAM_CREDENTIALS_MANAGE);
  const canWebhook = hasPermission(authCtx, PERMISSIONS.TELEGRAM_WEBHOOK_MANAGE);
  const canChats = hasPermission(authCtx, PERMISSIONS.TELEGRAM_DESTINATIONS_MANAGE);
  const canSendTest = hasPermission(authCtx, PERMISSIONS.TELEGRAM_TEST_SEND);
  const canTemplates = hasPermission(authCtx, PERMISSIONS.TELEGRAM_TEMPLATES_MANAGE);
  const canRetry = hasPermission(authCtx, PERMISSIONS.TELEGRAM_DELIVERIES_MANAGE);

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-6">
      <PageHeader
        title={isAr ? "نظام التواصل وتكامل تيليجرام" : "Communication System & Telegram Bot"}
        description={
          isAr
            ? "إدارة بوت تيليجرام الرسمي عبر Bot API، وتشفير المفاتيح بـ AES-256-GCM، والوجهات الموثّقة، وطابور الإرسال الموثوق."
            : "Official Telegram Bot API control center with AES-256-GCM encrypted credentials, webhooks, verified destinations, and PostgreSQL outbox logs."
        }
        actions={
          <Badge
            variant={
              data.configSummary.connectionStatus === "CONNECTED"
                ? "success"
                : data.configSummary.connectionStatus === "DISCONNECTED"
                  ? "neutral"
                  : "danger"
            }
          >
            {data.configSummary.connectionStatus}
          </Badge>
        }
      />

      {!data.encryptionReady ? (
        <Alert variant="info">
          {isAr
            ? "تنبيه الأمان: متغير SECRET_ENCRYPTION_KEY (بطول 32 بايت) غير مضبوط بعد في البيئة. اضبطه قبل حفظ رمز البوت المشفّر."
            : "Security notice: SECRET_ENCRYPTION_KEY (32 bytes) is not configured in environment variables yet. Set it before saving encrypted Telegram credentials."}
        </Alert>
      ) : null}

      <Grid cols={4} gap="medium">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-muted-foreground text-xs uppercase">
              {isAr ? "هوية البوت" : "Bot Identity"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="type-heading-sm text-brand-primary">
              {data.configSummary.botUsername ? `@${data.configSummary.botUsername}` : "—"}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-muted-foreground text-xs uppercase">
              {isAr ? "الأعضاء المرتبطون" : "Linked Members"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="type-heading-lg text-brand-accent">{data.stats.linkedMembers}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-muted-foreground text-xs uppercase">
              {isAr ? "الرسائل المرسلة" : "Sent Deliveries"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="type-heading-lg text-success">{data.stats.sentDeliveries}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-muted-foreground text-xs uppercase">
              {isAr ? "قيد الانتظار / فاشلة" : "Queued / Failed"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="type-heading-lg text-brand-secondary">
              {data.stats.queuedDeliveries} / {data.stats.failedDeliveries}
            </p>
          </CardContent>
        </Card>
      </Grid>

      <Card>
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle>
              {isAr ? "إعداد البوت والاتصال (Bot Setup)" : "Bot Setup & Connection"}
            </CardTitle>
            {data.configSummary.lastHealthCheckAt ? (
              <p className="text-text-muted mt-1 text-xs">
                {isAr ? "آخر فحص اتصال:" : "Last connection check:"}{" "}
                {formatDate(data.configSummary.lastHealthCheckAt, locale)}
              </p>
            ) : null}
          </div>
          <Badge
            variant={
              data.configSummary.connectionStatus === "CONNECTED"
                ? "success"
                : data.configSummary.connectionStatus === "DISCONNECTED"
                  ? "neutral"
                  : "danger"
            }
          >
            {data.configSummary.connectionStatus === "CONNECTED"
              ? isAr
                ? "متصل"
                : "Connected"
              : data.configSummary.connectionStatus === "DISCONNECTED"
                ? isAr
                  ? "غير متصل"
                  : "Disconnected"
                : isAr
                  ? "خطأ في الإعدادات"
                  : "Configuration Error"}
          </Badge>
        </CardHeader>
        <CardContent className="flex flex-col gap-5">
          {canCreds ? (
            <BotCredentialsForm
              locale={locale}
              hasBotToken={data.configSummary.hasBotToken}
              maskedTokenHint={data.configSummary.maskedTokenHint}
              botUsername={data.configSummary.botUsername}
              botDisplayName={data.configSummary.botDisplayName}
              botLogoFileId={data.configSummary.botLogoFileId}
              integrationEnabled={data.configSummary.integrationEnabled}
            />
          ) : (
            <p className="text-muted-foreground text-xs">
              {isAr
                ? "إدارة مفاتيح البوت مقيدة بصلاحية TELEGRAM_CREDENTIALS_MANAGE."
                : "Bot credential rotation requires TELEGRAM_CREDENTIALS_MANAGE."}
            </p>
          )}
          <div className="border-border border-t pt-4">
            <HealthAndWebhookControls
              locale={locale}
              canTest={canTest}
              canWebhook={canWebhook}
              canRotate={canCreds}
            />
            {data.configSummary.lastHealthError ? (
              <p className="text-danger mt-2 text-xs">{data.configSummary.lastHealthError}</p>
            ) : null}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
          <CardTitle>
            {isAr ? "المحادثات والمجموعات والقنوات الموثّقة" : "Verified Chats, Groups & Channels"}
          </CardTitle>
          <div className="flex flex-wrap items-center gap-2">
            {canChats ? <RegisterDestinationDialog locale={locale} /> : null}
            {canSendTest ? (
              <AdminTestMessageDialog locale={locale} destinations={data.destinations} />
            ) : null}
          </div>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          {data.destinations.length === 0 ? (
            <p className="text-muted-foreground text-sm">
              {isAr ? "لا توجد وجهات مسجلة بعد." : "No destinations registered yet."}
            </p>
          ) : (
            data.destinations.map((d) => (
              <div
                key={d.id}
                className="border-border flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3 text-sm"
              >
                <div>
                  <div className="text-brand-primary font-semibold">{d.title}</div>
                  <div className="text-muted-foreground text-xs">
                    {d.chatType} · ID: {d.telegramChatId.toString()}
                  </div>
                </div>
                <Badge variant={d.isVerified ? "success" : "neutral"}>
                  {d.isVerified ? (isAr ? "موثّق" : "Verified") : isAr ? "غير موثّق" : "Unverified"}
                </Badge>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
          <CardTitle>
            {isAr ? "قوالب الرسائل (عربي / إنجليزي)" : "Bilingual Message Templates"}
          </CardTitle>
          {canTemplates ? <MessageTemplateDialog locale={locale} /> : null}
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          {data.templates.length === 0 ? (
            <p className="text-muted-foreground text-sm">
              {isAr ? "لا توجد قوالب رسائل مسجلة بعد." : "No message templates saved yet."}
            </p>
          ) : (
            data.templates.map((t) => (
              <div key={t.id} className="border-border rounded-lg border p-3 text-xs">
                <div className="text-brand-primary font-semibold">
                  {t.name} (/{t.slug}) · {t.category} · v{t.version}
                </div>
                <div className="text-muted-foreground mt-1">EN: {t.bodyEn}</div>
                <div className="text-muted-foreground">AR: {t.bodyAr}</div>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>
            {isAr ? "سجل الإرسال وطابور Outbox" : "Delivery Logs & Retry Queue"}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {data.deliveries.length === 0 ? (
            <div className="text-muted-foreground flex items-center gap-2 text-sm">
              <Send className="h-4 w-4" />
              {isAr ? "لا توجد عمليات إرسال بعد." : "No Telegram deliveries recorded yet."}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-start text-sm">
                <thead>
                  <tr className="border-border text-muted-foreground border-b text-xs uppercase">
                    <th className="py-2 pe-4 text-start">{isAr ? "الفئة" : "Category"}</th>
                    <th className="py-2 pe-4 text-start">{isAr ? "الحالة" : "Status"}</th>
                    <th className="py-2 pe-4 text-start">{isAr ? "المحاولات" : "Attempts"}</th>
                    <th className="py-2 pe-4 text-start">{isAr ? "التاريخ" : "Created"}</th>
                    <th className="py-2 text-start">{isAr ? "إجراء" : "Action"}</th>
                  </tr>
                </thead>
                <tbody>
                  {data.deliveries.map((del) => (
                    <tr key={del.id} className="border-border border-b last:border-0">
                      <td className="py-2.5 pe-4 text-xs font-medium">{del.category}</td>
                      <td className="py-2.5 pe-4">
                        <Badge
                          variant={
                            del.status === "SENT"
                              ? "success"
                              : del.status === "FAILED"
                                ? "danger"
                                : "accent"
                          }
                        >
                          {del.status}
                        </Badge>
                      </td>
                      <td className="py-2.5 pe-4 text-xs">
                        {del.attemptCount} / {del.maxAttempts}
                      </td>
                      <td className="text-muted-foreground py-2.5 pe-4 text-xs">
                        {formatDate(del.createdAt, locale)}
                      </td>
                      <td className="py-2.5">
                        {canRetry && del.status === "FAILED" ? (
                          <RetryDeliveryButton locale={locale} deliveryId={del.id} />
                        ) : (
                          <span className="text-muted-foreground text-xs">—</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

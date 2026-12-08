import { ArrowLeft, Bell, Send } from "lucide-react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import {
  Alert,
  Avatar,
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui";
import { type Locale } from "@/i18n";
import { NotFoundError } from "@/lib/errors";
import { getCurrentAuthContext } from "@/modules/auth-server";
import { getBroadcastDeliveryReport } from "@/modules/notifications-server";
import { isSuperAdmin, PERMISSIONS } from "@/modules/rbac";
import { RetryFailedTelegramButton } from "../../../notification-messages/[id]/_components/retry-failed-button";

export const dynamic = "force-dynamic";

function tgStatusVariant(status: string): "success" | "danger" | "warning" | "neutral" {
  if (status === "SENT") return "success";
  if (status === "FAILED") return "danger";
  if (status === "QUEUED") return "warning";
  return "neutral";
}

export default async function TelegramBroadcastDetailPage({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}) {
  const { locale: rawLocale, id } = await params;
  const locale = rawLocale as Locale;
  const isAr = locale === "ar";
  const authCtx = await getCurrentAuthContext();
  if (!authCtx) redirect(`/${locale}/login`);

  const canView =
    isSuperAdmin(authCtx) ||
    authCtx.permissions.includes(PERMISSIONS.NOTIFICATION_MESSAGES_VIEW) ||
    authCtx.permissions.includes(PERMISSIONS.NOTIFICATION_MESSAGES_SEND);
  if (!canView) {
    return (
      <Alert variant="warning">
        {isAr
          ? "ليس لديك صلاحية عرض تقرير هذه الرسالة."
          : "You do not have permission to view this broadcast report."}
      </Alert>
    );
  }

  let report;
  try {
    report = await getBroadcastDeliveryReport(authCtx, id);
  } catch (err) {
    if (err instanceof NotFoundError) notFound();
    throw err;
  }

  const canRetry =
    isSuperAdmin(authCtx) || authCtx.permissions.includes(PERMISSIONS.NOTIFICATION_MESSAGES_SEND);
  const { broadcast } = report;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href={`/${locale}/admin/telegram/notification-messages`}>
          <Button type="button" variant="outline" size="sm">
            <ArrowLeft className="me-1.5 h-3.5 w-3.5" aria-hidden="true" />
            {isAr ? "العودة إلى الرسائل الجماعية" : "Back to Custom Broadcasts"}
          </Button>
        </Link>

        {canRetry && report.retryableFailedCount > 0 ? (
          <RetryFailedTelegramButton
            locale={locale}
            broadcastId={broadcast.id}
            retryableFailedCount={report.retryableFailedCount}
          />
        ) : null}
      </div>

      <Card>
        <CardHeader className="border-border-subtle border-b pb-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <CardTitle className="text-lg">
                {isAr ? broadcast.titleAr : broadcast.titleEn}
              </CardTitle>
              <p className="text-text-muted mt-1 text-xs">
                {broadcast.createdByName} ·{" "}
                {broadcast.createdAt.toLocaleString(locale === "ar" ? "ar-EG" : "en-US")}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="neutral">{broadcast.audienceType}</Badge>
              {broadcast.inAppEnabled ? (
                <Badge variant="info" className="gap-1">
                  <Bell className="h-3 w-3" aria-hidden="true" />
                  In-App
                </Badge>
              ) : null}
              {broadcast.telegramEnabled ? (
                <Badge variant="info" className="gap-1">
                  <Send className="h-3 w-3" aria-hidden="true" />
                  Telegram
                </Badge>
              ) : null}
            </div>
          </div>
        </CardHeader>
        <CardContent className="grid gap-4 pt-4 sm:grid-cols-4">
          <div className="border-border-subtle bg-surface-muted/40 rounded-lg border p-3">
            <p className="text-text-muted text-xs">
              {isAr ? "إجمالي المستلمين" : "Total Recipients"}
            </p>
            <p className="text-brand-primary mt-1 text-xl font-bold">{broadcast.totalRecipients}</p>
          </div>
          <div className="border-border-subtle bg-surface-muted/40 rounded-lg border p-3">
            <p className="text-text-muted text-xs">{isAr ? "إشعارات داخلية" : "In-App Created"}</p>
            <p className="text-brand-primary mt-1 text-xl font-bold">
              {broadcast.inAppCreatedCount}
            </p>
          </div>
          <div className="border-border-subtle bg-surface-muted/40 rounded-lg border p-3">
            <p className="text-text-muted text-xs">
              {isAr ? "تم إرسال تيليجرام" : "Telegram Sent"}
            </p>
            <p className="text-success-text mt-1 text-xl font-bold">
              {broadcast.telegramSentCount}
            </p>
          </div>
          <div className="border-border-subtle bg-surface-muted/40 rounded-lg border p-3">
            <p className="text-text-muted text-xs">
              {isAr ? "فشل / تخطي تيليجرام" : "TG Failed / Skipped"}
            </p>
            <p className="text-text-primary mt-1 text-xl font-bold">
              {broadcast.telegramFailedCount} / {broadcast.telegramSkippedCount}
            </p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="border-border-subtle border-b pb-3">
          <CardTitle className="text-base">
            {isAr
              ? `تقرير التسليم لكل مستلم (${report.recipients.length})`
              : `Recipient Delivery Report (${report.recipients.length})`}
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="max-h-[540px] overflow-y-auto">
            <Table>
              <TableHeader className="bg-surface-muted sticky top-0 z-10">
                <TableRow>
                  <TableHead>{isAr ? "المستلم" : "Recipient"}</TableHead>
                  <TableHead>{isAr ? "إشعار المنصة" : "In-App"}</TableHead>
                  <TableHead>{isAr ? "تيليجرام" : "Telegram"}</TableHead>
                  <TableHead>{isAr ? "تفاصيل الخطأ" : "Error / Note"}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {report.recipients.map((rec) => (
                  <TableRow key={rec.id}>
                    <TableCell>
                      <div className="flex items-center gap-2.5">
                        <Avatar
                          alt={rec.displayName}
                          fallback={rec.displayName.slice(0, 2).toUpperCase()}
                          size="sm"
                        />
                        <div>
                          <p className="text-text-primary text-sm font-medium">{rec.displayName}</p>
                          <p className="text-text-muted text-xs">@{rec.username}</p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant={rec.inAppStatus === "CREATED" ? "success" : "neutral"}>
                        {rec.inAppStatus}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant={tgStatusVariant(rec.telegramStatus)}>
                        {rec.telegramStatus}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-text-muted text-xs">
                      {rec.safeFailureCode ?? "—"}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

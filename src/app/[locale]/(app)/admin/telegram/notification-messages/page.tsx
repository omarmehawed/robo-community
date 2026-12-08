import { ArrowRight, Bell, History, Send } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  Alert,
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
import { getCurrentAuthContext } from "@/modules/auth-server";
import { getAudiencePickerData, listBroadcastHistory } from "@/modules/notifications-server";
import { isSuperAdmin, PERMISSIONS } from "@/modules/rbac";
import { NotificationComposerClient } from "../../notification-messages/_components/notification-composer-client";

export const dynamic = "force-dynamic";

function broadcastStatusVariant(
  status: string,
): "success" | "warning" | "danger" | "info" | "neutral" {
  switch (status) {
    case "COMPLETED":
      return "success";
    case "PARTIAL":
      return "warning";
    case "FAILED":
      return "danger";
    case "QUEUED":
    case "PROCESSING":
      return "info";
    default:
      return "neutral";
  }
}

export default async function TelegramBroadcastsPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { locale: rawLocale } = await params;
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
          ? "ليس لديك صلاحية الوصول إلى رسائل الإشعارات الجماعية."
          : "You do not have permission to access Telegram & In-App broadcasts."}
      </Alert>
    );
  }

  const canSend =
    isSuperAdmin(authCtx) || authCtx.permissions.includes(PERMISSIONS.NOTIFICATION_MESSAGES_SEND);

  const sp = await searchParams;
  const page = typeof sp.page === "string" ? Number.parseInt(sp.page, 10) || 1 : 1;

  const [picker, history] = await Promise.all([
    getAudiencePickerData(authCtx),
    listBroadcastHistory(authCtx, { page, pageSize: 15 }),
  ]);

  const totalPages = Math.max(1, history.pagination.totalPages);

  return (
    <div className="space-y-6">
      <NotificationComposerClient
        locale={locale}
        committees={picker.committees}
        activeUsers={picker.activeUsers}
        canTargetGlobal={picker.canTargetGlobal}
        restrictedCommitteeId={picker.restrictedCommitteeId}
        canSend={canSend}
      />

      <Card>
        <CardHeader className="border-border-subtle flex flex-row items-center justify-between gap-3 border-b pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <History className="text-brand-primary h-4 w-4" aria-hidden="true" />
            {isAr
              ? `سجل الرسائل الجماعية (${history.pagination.totalCount})`
              : `Broadcast History (${history.pagination.totalCount})`}
          </CardTitle>
          <span className="text-text-muted text-xs">
            {isAr
              ? `صفحة ${history.pagination.page} من ${totalPages}`
              : `Page ${history.pagination.page} of ${totalPages}`}
          </span>
        </CardHeader>
        <CardContent className="p-0">
          {history.items.length === 0 ? (
            <p className="text-text-muted p-8 text-center text-sm">
              {isAr
                ? "لم يتم إرسال أي رسائل جماعية بعد."
                : "No notification broadcasts have been sent yet."}
            </p>
          ) : (
            <div className="max-h-[480px] overflow-y-auto">
              <Table>
                <TableHeader className="bg-surface-muted sticky top-0 z-10">
                  <TableRow>
                    <TableHead>{isAr ? "العنوان" : "Title"}</TableHead>
                    <TableHead>{isAr ? "الجمهور" : "Audience"}</TableHead>
                    <TableHead>{isAr ? "القنوات" : "Channels"}</TableHead>
                    <TableHead>{isAr ? "الإحصائيات" : "Delivery Summary"}</TableHead>
                    <TableHead>{isAr ? "الحالة" : "Status"}</TableHead>
                    <TableHead>{isAr ? "التاريخ" : "Created"}</TableHead>
                    <TableHead className="text-end">{isAr ? "تقرير" : "Report"}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {history.items.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell>
                        <p className="text-text-primary font-medium">
                          {isAr ? item.titleAr : item.titleEn}
                        </p>
                        <p className="text-text-muted text-xs">{item.createdByName}</p>
                      </TableCell>
                      <TableCell>
                        <Badge variant="neutral">{item.audienceType}</Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-1">
                          {item.inAppEnabled ? (
                            <Badge variant="info" className="gap-1">
                              <Bell className="h-3 w-3" aria-hidden="true" />
                              In-App
                            </Badge>
                          ) : null}
                          {item.telegramEnabled ? (
                            <Badge variant="info" className="gap-1">
                              <Send className="h-3 w-3" aria-hidden="true" />
                              Telegram
                            </Badge>
                          ) : null}
                        </div>
                      </TableCell>
                      <TableCell className="text-text-secondary text-xs">
                        <div>
                          {isAr ? "المستلمون:" : "Recipients:"}{" "}
                          <strong className="text-text-primary">{item.totalRecipients}</strong>
                        </div>
                        <div className="text-text-muted text-[11px]">
                          TG: {item.telegramSentCount} sent · {item.telegramFailedCount} failed ·{" "}
                          {item.telegramSkippedCount} skipped
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant={broadcastStatusVariant(item.status)}>{item.status}</Badge>
                      </TableCell>
                      <TableCell className="text-text-muted text-xs whitespace-nowrap">
                        {item.createdAt.toLocaleString(locale === "ar" ? "ar-EG" : "en-US")}
                      </TableCell>
                      <TableCell className="text-end">
                        <Link href={`/${locale}/admin/telegram/notification-messages/${item.id}`}>
                          <Button type="button" variant="outline" size="sm">
                            {isAr ? "التفاصيل" : "Report"}
                            <ArrowRight className="ms-1 h-3.5 w-3.5" aria-hidden="true" />
                          </Button>
                        </Link>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

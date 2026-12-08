import { ShieldAlert } from "lucide-react";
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
  Input,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui";
import { type Locale } from "@/i18n";
import { getCurrentAuthContext } from "@/modules/auth-server";
import { isSuperAdmin, PERMISSIONS } from "@/modules/rbac";
import { listTelegramSecurityEvents } from "@/modules/telegram-server";

export const dynamic = "force-dynamic";

const ALLOWED_CATEGORIES = new Set([
  "AUTHENTICATION",
  "SECURITY",
  "PASSWORD_RECOVERY",
  "TASKS",
  "EVENTS",
  "COMPETITIONS",
  "RECRUITMENT",
  "MEMBERSHIP",
  "LEADERSHIP",
  "PERMISSIONS_AND_ACCESS",
  "SYSTEM",
]);

function deliveryVariant(status: string | null): "success" | "danger" | "warning" | "neutral" {
  if (!status) return "neutral";
  if (status === "SENT") return "success";
  if (status === "FAILED") return "danger";
  return "warning";
}

export default async function TelegramSecurityEventsPage({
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
    isSuperAdmin(authCtx) || authCtx.permissions.includes(PERMISSIONS.TELEGRAM_SECURITY_VIEW);
  if (!canView) {
    return (
      <Alert variant="warning">
        {isAr
          ? "ليس لديك صلاحية عرض سجل الأحداث الأمنية لتيليجرام."
          : "You do not have permission to view Telegram security events."}
      </Alert>
    );
  }

  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q : "";
  const rawCategory = typeof sp.category === "string" ? sp.category : "";
  const page = typeof sp.page === "string" ? Number.parseInt(sp.page, 10) || 1 : 1;
  const category = ALLOWED_CATEGORIES.has(rawCategory)
    ? (rawCategory as NonNullable<Parameters<typeof listTelegramSecurityEvents>[1]>["category"])
    : undefined;

  const result = await listTelegramSecurityEvents(authCtx, {
    ...(q ? { q } : {}),
    ...(category ? { category } : {}),
    page,
    pageSize: 20,
  });

  const totalPages = Math.max(1, result.pagination.totalPages);

  return (
    <div className="space-y-5">
      <Card>
        <CardContent className="p-4">
          <form method="GET" className="flex flex-wrap items-center gap-3">
            <Input
              name="q"
              defaultValue={q}
              placeholder={
                isAr
                  ? "ابحث بالحدث أو المستخدم أو عنوان IP..."
                  : "Search event key, user, or IP address..."
              }
              className="min-w-[240px] flex-1"
            />
            <select
              name="category"
              defaultValue={rawCategory}
              aria-label={isAr ? "التصنيف" : "Category"}
              className="border-border-default bg-surface-card text-text-primary focus:border-brand-accent h-10 rounded-lg border px-3 text-sm focus:outline-none"
            >
              <option value="">{isAr ? "كل التصنيفات" : "All Categories"}</option>
              <option value="AUTHENTICATION">AUTHENTICATION</option>
              <option value="SECURITY">SECURITY</option>
              <option value="PASSWORD_RECOVERY">PASSWORD_RECOVERY</option>
              <option value="PERMISSIONS_AND_ACCESS">PERMISSIONS_AND_ACCESS</option>
              <option value="RECRUITMENT">RECRUITMENT</option>
              <option value="SYSTEM">SYSTEM</option>
            </select>
            <Button type="submit" size="sm">
              {isAr ? "تصفية" : "Filter"}
            </Button>
            {q || rawCategory ? (
              <Link href={`/${locale}/admin/telegram/security`}>
                <Button type="button" variant="ghost" size="sm">
                  {isAr ? "إعادة تعيين" : "Reset"}
                </Button>
              </Link>
            ) : null}
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="border-border-subtle flex flex-row items-center justify-between gap-3 border-b pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <ShieldAlert className="text-brand-primary h-4 w-4" aria-hidden="true" />
            {isAr
              ? `سجل الأحداث الأمنية (${result.pagination.totalCount})`
              : `Security Events Timeline (${result.pagination.totalCount})`}
          </CardTitle>
          <span className="text-text-muted text-xs">
            {isAr
              ? `صفحة ${result.pagination.page} من ${totalPages}`
              : `Page ${result.pagination.page} of ${totalPages}`}
          </span>
        </CardHeader>
        <CardContent className="p-0">
          {result.items.length === 0 ? (
            <p className="text-text-muted p-8 text-center text-sm">
              {isAr
                ? "لا توجد أحداث أمنية مسجلة حتى الآن."
                : "No Telegram security events recorded yet."}
            </p>
          ) : (
            <div className="max-h-[560px] overflow-y-auto">
              <Table>
                <TableHeader className="bg-surface-muted sticky top-0 z-10">
                  <TableRow>
                    <TableHead>{isAr ? "الحدث" : "Event"}</TableHead>
                    <TableHead>{isAr ? "المستخدم المتأثر" : "Affected User"}</TableHead>
                    <TableHead>{isAr ? "المنفّذ" : "Actor"}</TableHead>
                    <TableHead>{isAr ? "IP والجهاز" : "IP & Device"}</TableHead>
                    <TableHead>{isAr ? "إشعار تيليجرام" : "Telegram Delivery"}</TableHead>
                    <TableHead>{isAr ? "التوقيت" : "Timestamp"}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {result.items.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell>
                        <div className="flex flex-col gap-1">
                          <code className="text-brand-primary text-xs font-semibold">
                            {item.eventKey}
                          </code>
                          <Badge variant="neutral" className="w-fit">
                            {item.category}
                          </Badge>
                        </div>
                      </TableCell>
                      <TableCell>
                        {item.affectedUserName ? (
                          <div className="text-xs">
                            <p className="text-text-primary font-medium">{item.affectedUserName}</p>
                            <p className="text-text-muted">@{item.affectedUsername}</p>
                          </div>
                        ) : (
                          <span className="text-text-muted text-xs">—</span>
                        )}
                      </TableCell>
                      <TableCell>
                        {item.actorName ? (
                          <div className="text-xs">
                            <p className="text-text-primary font-medium">{item.actorName}</p>
                            <p className="text-text-muted">@{item.actorUsername}</p>
                          </div>
                        ) : (
                          <span className="text-text-muted text-xs">
                            {isAr ? "النظام" : "System"}
                          </span>
                        )}
                      </TableCell>
                      <TableCell>
                        <div className="text-xs">
                          <p className="text-text-secondary font-mono">{item.ipAddress ?? "—"}</p>
                          {item.deviceSummary ? (
                            <p className="text-text-muted text-[11px]">{item.deviceSummary}</p>
                          ) : null}
                        </div>
                      </TableCell>
                      <TableCell>
                        {item.telegramDeliveryId ? (
                          <Badge variant={deliveryVariant(item.telegramDeliveryStatus)}>
                            {item.telegramDeliveryStatus ?? "LINKED"}
                          </Badge>
                        ) : (
                          <Badge variant="neutral">
                            {isAr ? "غير مُرسل (غير مرتبط)" : "Not Sent / Unlinked"}
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-text-muted text-xs whitespace-nowrap">
                        {item.createdAt.toLocaleString(locale === "ar" ? "ar-EG" : "en-US")}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}

          {totalPages > 1 ? (
            <div className="border-border-subtle flex items-center justify-between border-t px-4 py-3">
              {page > 1 ? (
                <Link
                  href={`/${locale}/admin/telegram/security?${new URLSearchParams({
                    ...(q ? { q } : {}),
                    ...(rawCategory ? { category: rawCategory } : {}),
                    page: String(page - 1),
                  }).toString()}`}
                >
                  <Button type="button" variant="outline" size="sm">
                    {isAr ? "السابق" : "Previous"}
                  </Button>
                </Link>
              ) : (
                <Button type="button" variant="outline" size="sm" disabled>
                  {isAr ? "السابق" : "Previous"}
                </Button>
              )}
              <span className="text-text-muted text-xs">
                {page} / {totalPages}
              </span>
              {page < totalPages ? (
                <Link
                  href={`/${locale}/admin/telegram/security?${new URLSearchParams({
                    ...(q ? { q } : {}),
                    ...(rawCategory ? { category: rawCategory } : {}),
                    page: String(page + 1),
                  }).toString()}`}
                >
                  <Button type="button" variant="outline" size="sm">
                    {isAr ? "التالي" : "Next"}
                  </Button>
                </Link>
              ) : (
                <Button type="button" variant="outline" size="sm" disabled>
                  {isAr ? "التالي" : "Next"}
                </Button>
              )}
            </div>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}

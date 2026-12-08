import { redirect } from "next/navigation";
import { Alert } from "@/components/ui";
import { type Locale } from "@/i18n";
import { getCurrentAuthContext } from "@/modules/auth-server";
import { isSuperAdmin, PERMISSIONS } from "@/modules/rbac";
import { listTelegramDeliveriesLog } from "@/modules/telegram-server";
import { DeliveriesLogClient } from "./_components/deliveries-log-client";

export const dynamic = "force-dynamic";

const ALLOWED_STATUSES = new Set([
  "QUEUED",
  "SENDING",
  "SENT",
  "RETRYING",
  "FAILED",
  "SKIPPED_DISABLED",
  "SKIPPED_UNLINKED",
]);

const ALLOWED_CATEGORIES = new Set([
  "SYSTEM",
  "SECURITY",
  "RECRUITMENT",
  "TASK",
  "EVENT",
  "COMPETITION",
  "ANNOUNCEMENT",
  "POINTS",
  "ADMIN_ALERT",
]);

export default async function TelegramDeliveriesPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { locale: rawLocale } = await params;
  const locale = rawLocale as Locale;
  const authCtx = await getCurrentAuthContext();
  if (!authCtx) redirect(`/${locale}/login`);

  const canView =
    isSuperAdmin(authCtx) || authCtx.permissions.includes(PERMISSIONS.TELEGRAM_DELIVERIES_VIEW);
  if (!canView) {
    return (
      <Alert variant="warning">
        {locale === "ar"
          ? "ليس لديك صلاحية عرض سجل رسائل تيليجرام."
          : "You do not have permission to view Telegram delivery logs."}
      </Alert>
    );
  }

  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q : "";
  const rawStatus = typeof sp.status === "string" ? sp.status : "";
  const rawCategory = typeof sp.category === "string" ? sp.category : "";
  const from = typeof sp.from === "string" ? sp.from : "";
  const to = typeof sp.to === "string" ? sp.to : "";
  const page = typeof sp.page === "string" ? Number.parseInt(sp.page, 10) || 1 : 1;

  const status = ALLOWED_STATUSES.has(rawStatus)
    ? (rawStatus as NonNullable<Parameters<typeof listTelegramDeliveriesLog>[1]>["status"])
    : undefined;
  const category = ALLOWED_CATEGORIES.has(rawCategory)
    ? (rawCategory as NonNullable<Parameters<typeof listTelegramDeliveriesLog>[1]>["category"])
    : undefined;

  const result = await listTelegramDeliveriesLog(authCtx, {
    ...(q ? { q } : {}),
    ...(status ? { status } : {}),
    ...(category ? { category } : {}),
    ...(from ? { from } : {}),
    ...(to ? { to } : {}),
    page,
    pageSize: 20,
  });

  const canRetry =
    isSuperAdmin(authCtx) || authCtx.permissions.includes(PERMISSIONS.TELEGRAM_DELIVERIES_RETRY);

  return (
    <DeliveriesLogClient
      locale={locale}
      items={result.items.map((item) => ({
        ...item,
        createdAt: item.createdAt.toISOString(),
        lastAttemptAt: item.lastAttemptAt ? item.lastAttemptAt.toISOString() : null,
        completedAt: item.completedAt ? item.completedAt.toISOString() : null,
      }))}
      total={result.pagination.totalCount}
      page={result.pagination.page}
      totalPages={Math.max(1, result.pagination.totalPages)}
      canRetry={canRetry}
      initialFilters={{
        q,
        status: rawStatus,
        category: rawCategory,
        from,
        to,
      }}
    />
  );
}

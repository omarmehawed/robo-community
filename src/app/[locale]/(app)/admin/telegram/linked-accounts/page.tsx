import { redirect } from "next/navigation";
import { Alert } from "@/components/ui";
import { type Locale } from "@/i18n";
import { getCurrentAuthContext } from "@/modules/auth-server";
import { isSuperAdmin, PERMISSIONS } from "@/modules/rbac";
import { listLinkedTelegramAccounts } from "@/modules/telegram-server";
import { LinkedAccountsClient } from "./_components/linked-accounts-client";

export const dynamic = "force-dynamic";

export default async function TelegramLinkedAccountsPage({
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
    isSuperAdmin(authCtx) ||
    authCtx.permissions.includes(PERMISSIONS.TELEGRAM_LINKED_ACCOUNTS_VIEW);
  if (!canView) {
    return (
      <Alert variant="warning">
        {locale === "ar"
          ? "ليس لديك صلاحية عرض الحسابات المرتبطة بتيليجرام."
          : "You do not have permission to view linked Telegram accounts."}
      </Alert>
    );
  }

  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q : "";
  const rawStatus = typeof sp.status === "string" ? sp.status : "LINKED";
  const status: "LINKED" | "UNLINKED" | "ALL" =
    rawStatus === "UNLINKED" || rawStatus === "ALL" ? rawStatus : "LINKED";

  const rows = await listLinkedTelegramAccounts(authCtx, {
    ...(q ? { q } : {}),
    status,
  });

  const canUnlink =
    isSuperAdmin(authCtx) ||
    authCtx.permissions.includes(PERMISSIONS.TELEGRAM_LINKED_ACCOUNTS_UNLINK);

  return (
    <LinkedAccountsClient
      locale={locale}
      rows={rows.map((r) => ({
        ...r,
        linkedAt: r.linkedAt.toISOString(),
        unlinkedAt: r.unlinkedAt ? r.unlinkedAt.toISOString() : null,
      }))}
      canUnlink={canUnlink}
      initialQ={q}
      initialStatus={status}
    />
  );
}

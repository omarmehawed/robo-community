import { redirect } from "next/navigation";
import { Alert } from "@/components/ui";
import { type Locale } from "@/i18n";
import { getCurrentAuthContext } from "@/modules/auth-server";
import { isSuperAdmin, PERMISSIONS } from "@/modules/rbac";
import { listTelegramMessageTemplates } from "@/modules/telegram-server";
import { TemplatesManagerClient } from "./_components/templates-manager-client";

export const dynamic = "force-dynamic";

export default async function TelegramTemplatesPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale: rawLocale } = await params;
  const locale = rawLocale as Locale;
  const authCtx = await getCurrentAuthContext();
  if (!authCtx) redirect(`/${locale}/login`);

  const canView =
    isSuperAdmin(authCtx) ||
    authCtx.permissions.includes(PERMISSIONS.TELEGRAM_TEMPLATES_VIEW) ||
    authCtx.permissions.includes(PERMISSIONS.TELEGRAM_TEMPLATES_MANAGE);
  if (!canView) {
    return (
      <Alert variant="warning">
        {locale === "ar"
          ? "ليس لديك صلاحية عرض قوالب رسائل تيليجرام."
          : "You do not have permission to view Telegram message templates."}
      </Alert>
    );
  }

  const templates = await listTelegramMessageTemplates(authCtx);
  const canManage =
    isSuperAdmin(authCtx) || authCtx.permissions.includes(PERMISSIONS.TELEGRAM_TEMPLATES_MANAGE);

  return (
    <TemplatesManagerClient
      locale={locale}
      templates={templates.map((t) => ({
        ...t,
        updatedAt: t.updatedAt.toISOString(),
      }))}
      canManage={canManage}
    />
  );
}

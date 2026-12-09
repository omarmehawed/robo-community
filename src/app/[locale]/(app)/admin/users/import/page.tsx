import { ShieldAlert } from "lucide-react";
import { type Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Alert } from "@/components/ui";
import { getAdminCopy } from "@/content/admin/copy";
import { isSupportedLocale } from "@/i18n";
import { getCurrentAuthContext } from "@/modules/auth-server";
import { hasPermission, PERMISSIONS } from "@/modules/rbac";
import { ImportUsersClient } from "./_components/import-users-client";

export const dynamic = "force-dynamic";

interface AdminImportUsersPageProps {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: AdminImportUsersPageProps): Promise<Metadata> {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) return {};
  const copy = getAdminCopy(locale);
  return {
    title: `${locale === "ar" ? "استيراد المستخدمين" : "Import Users"} — ${copy.brandTitle}`,
    robots: { index: false, follow: false },
  };
}

export default async function AdminImportUsersPage({ params }: AdminImportUsersPageProps) {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) notFound();

  const authCtx = await getCurrentAuthContext();
  if (!authCtx) {
    redirect(`/${locale}/login?next=/${locale}/admin/users/import`);
  }

  if (!hasPermission(authCtx, PERMISSIONS.SYSTEM_USERS_MANAGE)) {
    return (
      <div className="mx-auto max-w-2xl py-8">
        <Alert
          variant="danger"
          title={locale === "ar" ? "غير مصرح بالوصول" : "Access Denied"}
          className="flex items-start gap-3"
        >
          <ShieldAlert className="h-5 w-5 shrink-0" aria-hidden="true" />
          <span>
            {locale === "ar"
              ? "ليست لديك صلاحية لاستيراد المستخدمين."
              : "You do not have permission to import users."}
          </span>
        </Alert>
      </div>
    );
  }

  return <ImportUsersClient locale={locale} />;
}

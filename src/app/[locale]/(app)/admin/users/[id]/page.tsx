import { ArrowLeft, ShieldAlert } from "lucide-react";
import { type Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { PageHeader } from "@/components/shared";
import { Alert, Button } from "@/components/ui";
import { getAdminCopy } from "@/content/admin/copy";
import { isSupportedLocale } from "@/i18n";
import { getUserAdminDetailTabs } from "@/modules/admin-server";
import { getCurrentAuthContext } from "@/modules/auth-server";
import { hasPermission, isSuperAdmin, PERMISSIONS } from "@/modules/rbac";
import { UserDetailTabs } from "./_components/user-detail-tabs";

export const dynamic = "force-dynamic";

interface AdminUserDetailPageProps {
  params: Promise<{ locale: string; id: string }>;
}

export async function generateMetadata({ params }: AdminUserDetailPageProps): Promise<Metadata> {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) return {};
  const copy = getAdminCopy(locale);
  return {
    title: `${locale === "ar" ? "إدارة المستخدم" : "Manage User"} — ${copy.brandTitle}`,
    robots: { index: false, follow: false },
  };
}

export default async function AdminUserDetailPage({ params }: AdminUserDetailPageProps) {
  const { locale, id } = await params;
  if (!isSupportedLocale(locale)) notFound();

  const authCtx = await getCurrentAuthContext();
  if (!authCtx) redirect(`/${locale}/login?next=/${locale}/admin/users/${id}`);

  const isAr = locale === "ar";
  if (!hasPermission(authCtx, PERMISSIONS.SYSTEM_USERS_MANAGE)) {
    return (
      <div className="mx-auto max-w-4xl">
        <Alert variant="danger">
          <ShieldAlert className="me-2 inline h-4 w-4" aria-hidden="true" />
          {isAr
            ? "ليست لديك صلاحية إدارة حسابات المستخدمين."
            : "You do not have permission to manage user accounts."}
        </Alert>
      </div>
    );
  }

  let data;
  try {
    data = await getUserAdminDetailTabs(authCtx, id);
  } catch {
    notFound();
  }

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-6">
      <PageHeader
        title={`${data.profile.displayName} (@${data.profile.username})`}
        description={
          isAr
            ? "إدارة الملف الشخصي، الأدوار والصلاحيات، الأمان والجلسات، وسجل التدقيق."
            : "Manage user profile, roles & overrides, security sessions, and audit history."
        }
        actions={
          <Button asChild variant="outline" size="sm">
            <Link href={`/${locale}/admin/users`}>
              <ArrowLeft className="me-1.5 h-4 w-4" aria-hidden="true" />
              {isAr ? "عودة لدليل المستخدمين" : "Back to Users"}
            </Link>
          </Button>
        }
      />

      <UserDetailTabs
        locale={locale}
        actorUserId={authCtx.userId}
        isActorSuperAdmin={isSuperAdmin(authCtx)}
        data={data}
      />
    </div>
  );
}

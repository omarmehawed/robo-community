import { ShieldAlert, Users } from "lucide-react";
import { type Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { PageHeader } from "@/components/shared";
import { Alert, Button } from "@/components/ui";
import { getAdminCopy } from "@/content/admin/copy";
import { isSupportedLocale } from "@/i18n";
import { listFunctionalRolesAndPermissions } from "@/modules/admin-server";
import { getCurrentAuthContext } from "@/modules/auth-server";
import { isSuperAdmin } from "@/modules/rbac";
import { RolesMatrixClient } from "./_components/roles-matrix-client";

export const dynamic = "force-dynamic";

interface AdminRolesPageProps {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: AdminRolesPageProps): Promise<Metadata> {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) return {};
  const copy = getAdminCopy(locale);
  return {
    title: `${copy.roles.title} — ${copy.brandTitle}`,
    robots: { index: false, follow: false },
  };
}

export default async function AdminRolesPage({ params }: AdminRolesPageProps) {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) notFound();

  const authCtx = await getCurrentAuthContext();
  if (!authCtx) redirect(`/${locale}/login?next=/${locale}/admin/roles`);

  const isAr = locale === "ar";

  if (!isSuperAdmin(authCtx)) {
    return (
      <div className="mx-auto max-w-4xl">
        <Alert variant="danger">
          <ShieldAlert className="me-2 inline h-4 w-4" aria-hidden="true" />
          {isAr
            ? "هذه الصفحة مقصورة على مدير النظام الأعلى (SUPER_ADMIN) فقط."
            : "Only SUPER_ADMIN accounts can manage Functional Roles and platform permissions."}
        </Alert>
      </div>
    );
  }

  const data = await listFunctionalRolesAndPermissions(authCtx);

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-6">
      <PageHeader
        title={isAr ? "الأدوار الوظيفية والصلاحيات" : "Functional Roles & Permissions"}
        description={
          isAr
            ? "تكوين صلاحيات ونطاقات الأدوار الوظيفية الخمسة ديناميكياً من قاعدة البيانات."
            : "Dynamically configure permissions and scopes for the five predefined Functional Roles."
        }
        actions={
          <Button asChild variant="outline" size="sm">
            <Link href={`/${locale}/admin/users`}>
              <Users className="me-1.5 h-4 w-4" aria-hidden="true" />
              {isAr ? "المستخدمون والاستثناءات" : "Users & External Overrides"}
            </Link>
          </Button>
        }
      />
      <RolesMatrixClient
        locale={locale}
        functionalRoles={data.functionalRoles}
        studentBaselinePermissions={data.studentBaselinePermissions}
        permissions={data.permissions}
      />
    </div>
  );
}

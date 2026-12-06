import { ShieldAlert } from "lucide-react";
import { type Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { PageHeader } from "@/components/shared";
import { Alert } from "@/components/ui";
import { getAdminCopy } from "@/content/admin/copy";
import { isSupportedLocale } from "@/i18n";
import {
  listRolesAndPermissions,
  PROTECTED_SYSTEM_ADMIN_PERMISSIONS,
} from "@/modules/admin-server";
import { getCurrentAuthContext } from "@/modules/auth-server";
import { hasPermission, PERMISSIONS } from "@/modules/rbac";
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

  const copy = getAdminCopy(locale);

  if (!hasPermission(authCtx, PERMISSIONS.RBAC_ROLES_VIEW)) {
    return (
      <div className="mx-auto max-w-4xl">
        <Alert variant="danger">
          <ShieldAlert className="me-2 inline h-4 w-4" aria-hidden="true" />
          You do not have permission to view roles and permissions.
        </Alert>
      </div>
    );
  }

  const data = await listRolesAndPermissions(authCtx);
  const canManage = hasPermission(authCtx, PERMISSIONS.RBAC_ROLES_MANAGE);

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-6">
      <PageHeader title={copy.roles.title} description={copy.roles.subtitle} />
      <RolesMatrixClient
        locale={locale}
        copy={copy.roles}
        roles={data.roles}
        permissions={data.permissions}
        canManage={canManage}
        protectedSystemAdminKeys={Array.from(PROTECTED_SYSTEM_ADMIN_PERMISSIONS)}
      />
    </div>
  );
}

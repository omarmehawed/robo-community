import { ShieldAlert } from "lucide-react";
import { type Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Alert } from "@/components/ui";
import { getAdminCopy } from "@/content/admin/copy";
import { isSupportedLocale } from "@/i18n";
import { listUsersDirectory, type UserDirectorySortBy } from "@/modules/admin-server";
import { getCurrentAuthContext } from "@/modules/auth-server";
import {
  hasPermission,
  isSuperAdmin,
  PERMISSIONS,
  type AccountStatusValue,
  type FunctionalRoleValue,
  type SystemRoleValue,
} from "@/modules/rbac";
import { UsersDirectoryClient } from "./_components/users-directory-client";

export const dynamic = "force-dynamic";

interface AdminUsersPageProps {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{
    q?: string;
    status?: string;
    systemRole?: string;
    functionalRole?: string;
    committeeId?: string;
    createdFrom?: string;
    createdTo?: string;
    sortBy?: string;
    sortDir?: string;
    page?: string;
    pageSize?: string;
  }>;
}

export async function generateMetadata({ params }: AdminUsersPageProps): Promise<Metadata> {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) return {};
  const copy = getAdminCopy(locale);
  return {
    title: `${locale === "ar" ? "إدارة المستخدمين" : "User Management"} — ${copy.brandTitle}`,
    robots: { index: false, follow: false },
  };
}

const VALID_SORT_BY: ReadonlySet<string> = new Set([
  "createdAt",
  "lastLoginAt",
  "displayName",
  "username",
  "status",
]);

export default async function AdminUsersPage({ params, searchParams }: AdminUsersPageProps) {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) notFound();

  const authCtx = await getCurrentAuthContext();
  if (!authCtx) redirect(`/${locale}/login?next=/${locale}/admin/users`);

  const isAr = locale === "ar";
  if (!hasPermission(authCtx, PERMISSIONS.SYSTEM_USERS_MANAGE)) {
    return (
      <div className="mx-auto max-w-4xl">
        <Alert variant="danger">
          <ShieldAlert className="me-2 inline h-4 w-4" aria-hidden="true" />
          {isAr
            ? "ليست لديك صلاحية إدارة حسابات المستخدمين."
            : "You do not have permission to manage platform user accounts."}
        </Alert>
      </div>
    );
  }

  const sp = await searchParams;
  const q = sp.q?.trim() ?? "";
  const status = sp.status?.trim() ?? "";
  const systemRole = sp.systemRole?.trim() ?? "";
  const functionalRole = sp.functionalRole?.trim() ?? "";
  const committeeId = sp.committeeId?.trim() ?? "";
  const createdFrom = sp.createdFrom?.trim() ?? "";
  const createdTo = sp.createdTo?.trim() ?? "";
  const sortBy: UserDirectorySortBy =
    sp.sortBy && VALID_SORT_BY.has(sp.sortBy) ? (sp.sortBy as UserDirectorySortBy) : "createdAt";
  const sortDir: "asc" | "desc" = sp.sortDir === "asc" ? "asc" : "desc";
  const page = Math.max(Number(sp.page ?? "1") || 1, 1);
  const pageSize = Number(sp.pageSize ?? "15") || 15;

  const directory = await listUsersDirectory(authCtx, {
    ...(q ? { q } : {}),
    ...(status ? { status: status as AccountStatusValue } : {}),
    ...(systemRole === "SUPER_ADMIN" || systemRole === "STUDENT"
      ? { systemRole: systemRole as SystemRoleValue }
      : {}),
    ...(functionalRole ? { functionalRole: functionalRole as FunctionalRoleValue } : {}),
    ...(committeeId ? { committeeId } : {}),
    ...(createdFrom ? { createdFrom } : {}),
    ...(createdTo ? { createdTo } : {}),
    sortBy,
    sortDir,
    page,
    pageSize,
  });

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-6">
      <UsersDirectoryClient
        locale={locale}
        actorUserId={authCtx.userId}
        isActorSuperAdmin={isSuperAdmin(authCtx)}
        items={directory.items}
        pagination={directory.pagination}
        committees={directory.committees}
        functionalRoles={directory.functionalRoles}
        filters={{
          q,
          status,
          systemRole,
          functionalRole,
          committeeId,
          createdFrom,
          createdTo,
          sortBy,
          sortDir,
          pageSize: directory.pagination.pageSize,
        }}
      />
    </div>
  );
}

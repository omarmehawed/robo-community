import { Search, ShieldAlert, ShieldCheck, SlidersHorizontal } from "lucide-react";
import { type Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { PageHeader } from "@/components/shared";
import {
  Alert,
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Input,
} from "@/components/ui";
import { getAdminCopy } from "@/content/admin/copy";
import { isSupportedLocale } from "@/i18n";
import { listPlatformUsersForRbac } from "@/modules/admin-server";
import { getCurrentAuthContext } from "@/modules/auth-server";
import { isSuperAdmin } from "@/modules/rbac";

export const dynamic = "force-dynamic";

interface AdminUsersPageProps {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ q?: string; page?: string }>;
}

export async function generateMetadata({ params }: AdminUsersPageProps): Promise<Metadata> {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) return {};
  const copy = getAdminCopy(locale);
  return {
    title: `${locale === "ar" ? "المستخدمون وصلاحياتهم" : "Users & Permissions"} — ${copy.brandTitle}`,
    robots: { index: false, follow: false },
  };
}

export default async function AdminUsersPage({ params, searchParams }: AdminUsersPageProps) {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) notFound();

  const authCtx = await getCurrentAuthContext();
  if (!authCtx) redirect(`/${locale}/login?next=/${locale}/admin/users`);

  const isAr = locale === "ar";
  if (!isSuperAdmin(authCtx)) {
    return (
      <div className="mx-auto max-w-4xl">
        <Alert variant="danger">
          <ShieldAlert className="me-2 inline h-4 w-4" aria-hidden="true" />
          {isAr
            ? "هذه الصفحة مقصورة على مدير النظام الأعلى (SUPER_ADMIN) فقط."
            : "Only SUPER_ADMIN accounts can inspect users and manage External Permission Overrides."}
        </Alert>
      </div>
    );
  }

  const sp = await searchParams;
  const search = sp.q?.trim() ?? "";
  const page = Math.max(Number(sp.page ?? "1") || 1, 1);
  const usersPage = await listPlatformUsersForRbac(authCtx, {
    ...(search ? { search } : {}),
    page,
  });
  const users = usersPage.items;

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-6">
      <PageHeader
        title={isAr ? "المستخدمون والاستثناءات" : "Users & External Overrides"}
        description={
          isAr
            ? "إدارة أدوار النظام، استثناءات الصلاحيات الفردية (GRANT / DENY)، وتشخيص الصلاحيات الفعلية لكل مستخدم."
            : "Manage System Roles, per-user External Permission Overrides (GRANT / DENY), and inspect Effective Permissions."
        }
        actions={
          <Button asChild variant="outline" size="sm">
            <Link href={`/${locale}/admin/roles`}>
              <SlidersHorizontal className="me-1.5 h-4 w-4" aria-hidden="true" />
              {isAr ? "الأدوار الوظيفية" : "Functional Roles"}
            </Link>
          </Button>
        }
      />

      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <CardTitle className="text-base">
              {isAr
                ? `حسابات المنصة (${usersPage.totalCount})`
                : `Platform Accounts (${usersPage.totalCount})`}
            </CardTitle>
            <form method="get" className="flex items-center gap-2">
              <div className="relative w-64">
                <Search
                  className="text-muted-foreground pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2"
                  aria-hidden="true"
                />
                <Input
                  type="search"
                  name="q"
                  defaultValue={search}
                  placeholder={
                    isAr ? "بحث بالاسم أو اسم المستخدم..." : "Search username, name, code..."
                  }
                  className="ps-9"
                />
              </div>
              <Button type="submit" size="sm" variant="outline">
                {isAr ? "بحث" : "Search"}
              </Button>
            </form>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-start text-sm">
              <thead>
                <tr className="border-border bg-surface-secondary border-y text-xs uppercase">
                  <th className="text-muted-foreground px-5 py-3 font-semibold">
                    {isAr ? "المستخدم" : "User"}
                  </th>
                  <th className="text-muted-foreground px-4 py-3 font-semibold">
                    {isAr ? "دور النظام" : "System Role"}
                  </th>
                  <th className="text-muted-foreground px-4 py-3 font-semibold">
                    {isAr ? "الدور الوظيفي" : "Functional Role"}
                  </th>
                  <th className="text-muted-foreground px-4 py-3 font-semibold">
                    {isAr ? "اللجنة / الحالة" : "Committee / Status"}
                  </th>
                  <th className="text-muted-foreground px-4 py-3 font-semibold">
                    {isAr ? "الاستثناءات" : "Overrides"}
                  </th>
                  <th className="text-muted-foreground px-5 py-3 text-end font-semibold">
                    {isAr ? "إدارة" : "Manage"}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-border divide-y">
                {users.map((u) => (
                  <tr key={u.id} className="hover:bg-surface-secondary/50">
                    <td className="px-5 py-3">
                      <p className="text-foreground font-medium">{u.displayName}</p>
                      <p className="type-mono text-muted-foreground text-xs">
                        @{u.username}
                        {u.memberCode ? ` · ${u.memberCode}` : ""}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={u.systemRole === "SUPER_ADMIN" ? "accent" : "neutral"}>
                        {u.systemRole === "SUPER_ADMIN" ? (
                          <ShieldCheck className="me-1 h-3 w-3" aria-hidden="true" />
                        ) : null}
                        {u.systemRole}
                      </Badge>
                    </td>
                    <td className="px-4 py-3">
                      {u.functionalRole ? (
                        <Badge variant="primary">{u.functionalRole}</Badge>
                      ) : (
                        <span className="text-muted-foreground text-xs">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {u.activeCommitteeCode ? (
                          <Badge variant="neutral">{u.activeCommitteeCode}</Badge>
                        ) : null}
                        {u.membershipStatus ? (
                          <Badge
                            variant={
                              u.membershipStatus === "ACTIVE"
                                ? "success"
                                : u.membershipStatus === "ALUMNI"
                                  ? "accent"
                                  : "warning"
                            }
                          >
                            {u.membershipStatus}
                          </Badge>
                        ) : (
                          <Badge variant="neutral">{u.accountStatus}</Badge>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      {u.activeOverrideCount > 0 ? (
                        <Badge variant="warning">{u.activeOverrideCount}</Badge>
                      ) : (
                        <span className="text-muted-foreground text-xs">0</span>
                      )}
                    </td>
                    <td className="px-5 py-3 text-end">
                      <Button asChild size="sm" variant="outline">
                        <Link href={`/${locale}/admin/users/${u.id}`}>
                          {isAr ? "تفاصيل الصلاحيات" : "Inspect & Overrides"}
                        </Link>
                      </Button>
                    </td>
                  </tr>
                ))}
                {users.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="text-muted-foreground px-5 py-8 text-center text-sm">
                      {isAr ? "لا يوجد مستخدمون مطابقون للبحث." : "No matching users found."}
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
          {usersPage.totalPages > 1 ? (
            <div className="border-border flex items-center justify-between border-t px-5 py-3 text-xs">
              <span className="text-muted-foreground">
                {isAr
                  ? `صفحة ${usersPage.page} من ${usersPage.totalPages}`
                  : `Page ${usersPage.page} of ${usersPage.totalPages}`}
              </span>
              <div className="flex items-center gap-2">
                {usersPage.page > 1 ? (
                  <Button asChild size="sm" variant="outline">
                    <Link
                      href={`/${locale}/admin/users?page=${usersPage.page - 1}${search ? `&q=${encodeURIComponent(search)}` : ""}`}
                    >
                      {isAr ? "السابق" : "Previous"}
                    </Link>
                  </Button>
                ) : null}
                {usersPage.page < usersPage.totalPages ? (
                  <Button asChild size="sm" variant="outline">
                    <Link
                      href={`/${locale}/admin/users?page=${usersPage.page + 1}${search ? `&q=${encodeURIComponent(search)}` : ""}`}
                    >
                      {isAr ? "التالي" : "Next"}
                    </Link>
                  </Button>
                ) : null}
              </div>
            </div>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}

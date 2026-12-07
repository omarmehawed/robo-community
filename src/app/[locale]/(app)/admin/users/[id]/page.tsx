import { ArrowLeft, ShieldAlert, ShieldCheck } from "lucide-react";
import { type Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { PageHeader } from "@/components/shared";
import { Alert, Badge, Button, Card, CardContent, CardHeader, CardTitle } from "@/components/ui";
import { getAdminCopy } from "@/content/admin/copy";
import { isSupportedLocale } from "@/i18n";
import { getUserAuthorizationDetail } from "@/modules/admin-server";
import { getCurrentAuthContext } from "@/modules/auth-server";
import { isSuperAdmin } from "@/modules/rbac";
import {
  AddExternalOverrideDialog,
  ChangeSystemRoleForm,
  RevokeOverrideButton,
} from "./_components/user-rbac-forms";

export const dynamic = "force-dynamic";

interface AdminUserDetailPageProps {
  params: Promise<{ locale: string; id: string }>;
}

export async function generateMetadata({ params }: AdminUserDetailPageProps): Promise<Metadata> {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) return {};
  const copy = getAdminCopy(locale);
  return {
    title: `${locale === "ar" ? "تفاصيل صلاحيات المستخدم" : "User Authorization"} — ${copy.brandTitle}`,
    robots: { index: false, follow: false },
  };
}

export default async function AdminUserDetailPage({ params }: AdminUserDetailPageProps) {
  const { locale, id } = await params;
  if (!isSupportedLocale(locale)) notFound();

  const authCtx = await getCurrentAuthContext();
  if (!authCtx) redirect(`/${locale}/login?next=/${locale}/admin/users/${id}`);

  const isAr = locale === "ar";
  if (!isSuperAdmin(authCtx)) {
    return (
      <div className="mx-auto max-w-4xl">
        <Alert variant="danger">
          <ShieldAlert className="me-2 inline h-4 w-4" aria-hidden="true" />
          {isAr
            ? "هذه الصفحة مقصورة على مدير النظام الأعلى (SUPER_ADMIN) فقط."
            : "Only SUPER_ADMIN accounts can inspect user authorization and manage External Overrides."}
        </Alert>
      </div>
    );
  }

  let detail;
  try {
    detail = await getUserAuthorizationDetail(authCtx, id);
  } catch {
    notFound();
  }

  const { user, trace, activeOverrides, overrideHistory, overrideablePermissions, committees } =
    detail;
  const isTargetSuperAdmin = user.systemRole === "SUPER_ADMIN";

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-6">
      <PageHeader
        title={`${user.displayName} (@${user.username})`}
        description={
          isAr
            ? "تحليل الصلاحيات الفعلية وإدارة دور النظام والاستثناءات الفردية."
            : "Effective Permission troubleshooting, System Role control, and per-user External Overrides."
        }
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {!isTargetSuperAdmin ? (
              <AddExternalOverrideDialog
                locale={locale}
                userId={user.id}
                permissions={overrideablePermissions}
                committees={committees}
                defaultCommitteeId={user.member?.activeCommittee?.id ?? null}
              />
            ) : null}
            <Button asChild variant="outline" size="sm">
              <Link href={`/${locale}/admin/users`}>
                <ArrowLeft className="me-1.5 h-4 w-4" aria-hidden="true" />
                {isAr ? "عودة للمستخدمين" : "Back to Users"}
              </Link>
            </Button>
          </div>
        }
      />

      {/* Summary & System Role Layer */}
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">
              {isAr ? "ملخص طبقات الصلاحية" : "Authorization Layers Summary"}
            </CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <div>
              <p className="type-caption text-muted-foreground">
                {isAr ? "دور النظام (System Role)" : "System Role"}
              </p>
              <div className="mt-1">
                <Badge variant={isTargetSuperAdmin ? "accent" : "neutral"}>
                  {isTargetSuperAdmin ? (
                    <ShieldCheck className="me-1 h-3 w-3" aria-hidden="true" />
                  ) : null}
                  {user.systemRole}
                </Badge>
              </div>
            </div>
            <div>
              <p className="type-caption text-muted-foreground">
                {isAr ? "الدور الوظيفي (Functional Role)" : "Functional Role"}
              </p>
              <div className="mt-1">
                {user.member?.functionalRole ? (
                  <Badge variant="primary">{user.member.functionalRole}</Badge>
                ) : (
                  <span className="text-muted-foreground text-sm">
                    {isAr ? "غير مسند" : "None assigned"}
                  </span>
                )}
              </div>
            </div>
            <div>
              <p className="type-caption text-muted-foreground">
                {isAr ? "حالة العضوية (Membership Status)" : "Membership Status"}
              </p>
              <div className="mt-1">
                {user.member ? (
                  <Badge
                    variant={
                      user.member.status === "ACTIVE"
                        ? "success"
                        : user.member.status === "ALUMNI"
                          ? "accent"
                          : "warning"
                    }
                  >
                    {user.member.status}
                  </Badge>
                ) : (
                  <span className="text-muted-foreground text-sm">
                    {isAr ? "لا يوجد ملف عضو" : "No member profile"}
                  </span>
                )}
              </div>
            </div>
            <div>
              <p className="type-caption text-muted-foreground">
                {isAr ? "اللجنة النشطة" : "Active Committee"}
              </p>
              <p className="mt-1 text-sm font-medium">
                {user.member?.activeCommittee
                  ? `${user.member.activeCommittee.code} — ${isAr ? user.member.activeCommittee.nameAr : user.member.activeCommittee.nameEn}`
                  : "—"}
              </p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">
              {isAr ? "تغيير دور النظام" : "System Role Assignment"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ChangeSystemRoleForm
              locale={locale}
              targetUserId={user.id}
              currentSystemRole={user.systemRole}
            />
          </CardContent>
        </Card>
      </div>

      {/* Active External Overrides */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle className="text-base">
              {isAr
                ? `الاستثناءات الفردية النشطة (${activeOverrides.length})`
                : `Active External Permission Overrides (${activeOverrides.length})`}
            </CardTitle>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {isTargetSuperAdmin ? (
            <div className="p-5">
              <Alert variant="info">
                {isAr
                  ? "حسابات SUPER_ADMIN تملك صلاحية مطلقة ولا تخضع للاستثناءات الفردية."
                  : "SUPER_ADMIN accounts have unrestricted authority and cannot be modified via External Overrides."}
              </Alert>
            </div>
          ) : activeOverrides.length === 0 ? (
            <p className="text-muted-foreground px-5 py-6 text-sm">
              {isAr
                ? "لا توجد استثناءات فردية نشطة لهذا المستخدم."
                : "No active External Permission Overrides for this user."}
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-start text-sm">
                <thead>
                  <tr className="border-border bg-surface-secondary border-y text-xs uppercase">
                    <th className="text-muted-foreground px-5 py-3 font-semibold">
                      {isAr ? "الصلاحية" : "Permission"}
                    </th>
                    <th className="text-muted-foreground px-4 py-3 font-semibold">
                      {isAr ? "التأثير / النطاق" : "Effect / Scope"}
                    </th>
                    <th className="text-muted-foreground px-4 py-3 font-semibold">
                      {isAr ? "السبب" : "Reason"}
                    </th>
                    <th className="text-muted-foreground px-5 py-3 text-end font-semibold">
                      {isAr ? "إجراء" : "Action"}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-border divide-y">
                  {activeOverrides.map((ov) => (
                    <tr key={ov.id} className="hover:bg-surface-secondary/50">
                      <td className="px-5 py-3">
                        <p className="type-mono text-brand-primary text-xs font-semibold">
                          {ov.permissionKey}
                        </p>
                        <p className="type-caption text-muted-foreground">
                          {isAr ? ov.permissionNameAr : ov.permissionNameEn}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Badge variant={ov.effect === "GRANT" ? "success" : "danger"}>
                            {ov.effect}
                          </Badge>
                          <Badge variant="neutral">
                            {ov.scope}
                            {ov.committeeCode ? ` (${ov.committeeCode})` : ""}
                          </Badge>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <p className="text-sm">{ov.reason}</p>
                        <p className="type-caption text-muted-foreground">
                          @{ov.createdByUsername} · {ov.createdAt.toISOString().slice(0, 10)}
                        </p>
                      </td>
                      <td className="px-5 py-3 text-end">
                        <RevokeOverrideButton locale={locale} overrideId={ov.id} userId={user.id} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Effective Permission Troubleshooting Overview */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">
            {isAr
              ? "جدول تشخيص الصلاحيات الفعلية (Effective Permissions)"
              : "Effective Permission Overview (Troubleshooting Trace)"}
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-start text-xs">
              <thead>
                <tr className="border-border bg-surface-secondary border-y uppercase">
                  <th className="text-muted-foreground px-4 py-2.5 font-semibold">Permission</th>
                  <th className="text-muted-foreground px-3 py-2.5 font-semibold">System Role</th>
                  <th className="text-muted-foreground px-3 py-2.5 font-semibold">
                    Functional Role
                  </th>
                  <th className="text-muted-foreground px-3 py-2.5 font-semibold">
                    External Override
                  </th>
                  <th className="text-muted-foreground px-3 py-2.5 font-semibold">Status Block</th>
                  <th className="text-muted-foreground px-4 py-2.5 text-end font-semibold">
                    Effective Result
                  </th>
                </tr>
              </thead>
              <tbody className="divide-border divide-y">
                {trace.map((row) => (
                  <tr key={row.key} className="hover:bg-surface-secondary/40">
                    <td className="px-4 py-2">
                      <span className="type-mono text-brand-primary font-semibold">{row.key}</span>
                    </td>
                    <td className="px-3 py-2">
                      {row.inheritedFromSystemRole ? (
                        <Badge variant="neutral">{row.inheritedFromSystemRole}</Badge>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </td>
                    <td className="px-3 py-2">
                      {row.inheritedFromFunctionalRole ? (
                        <Badge variant="primary">{row.inheritedFromFunctionalRole}</Badge>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </td>
                    <td className="px-3 py-2">
                      {row.externalDenyScope ? (
                        <Badge variant="danger">DENY ({row.externalDenyScope})</Badge>
                      ) : row.externalGrantScope ? (
                        <Badge variant="success">GRANT ({row.externalGrantScope})</Badge>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </td>
                    <td className="px-3 py-2">
                      {row.blockedBy === "MEMBERSHIP_STATUS" ? (
                        <Badge variant="warning">BLOCKED ({user.member?.status})</Badge>
                      ) : row.blockedBy !== "NONE" && row.blockedBy !== "NOT_GRANTED" ? (
                        <Badge variant="neutral">{row.blockedBy}</Badge>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </td>
                    <td className="px-4 py-2 text-end">
                      {row.allowed && row.effectiveScope ? (
                        <Badge variant="success">{row.effectiveScope}</Badge>
                      ) : (
                        <Badge variant="neutral">DENIED</Badge>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Override History */}
      {overrideHistory.length > 0 ? (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">
              {isAr ? "سجل الاستثناءات الفردية" : "External Override Audit History"}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-start text-xs">
                <thead>
                  <tr className="border-border bg-surface-secondary border-y uppercase">
                    <th className="text-muted-foreground px-4 py-2.5 font-semibold">Permission</th>
                    <th className="text-muted-foreground px-3 py-2.5 font-semibold">Effect</th>
                    <th className="text-muted-foreground px-3 py-2.5 font-semibold">Reason</th>
                    <th className="text-muted-foreground px-4 py-2.5 font-semibold">State</th>
                  </tr>
                </thead>
                <tbody className="divide-border divide-y">
                  {overrideHistory.map((ov) => (
                    <tr key={ov.id}>
                      <td className="type-mono px-4 py-2">{ov.permissionKey}</td>
                      <td className="px-3 py-2">
                        {ov.effect} · {ov.scope}
                        {ov.committeeCode ? ` (${ov.committeeCode})` : ""}
                      </td>
                      <td className="px-3 py-2">
                        {ov.reason}{" "}
                        <span className="text-muted-foreground">(@{ov.createdByUsername})</span>
                      </td>
                      <td className="px-4 py-2">
                        {ov.revokedAt ? (
                          <span className="text-muted-foreground">
                            Revoked {ov.revokedAt.toISOString().slice(0, 10)} by @
                            {ov.revokedByUsername}
                            {ov.revokedReason ? ` — ${ov.revokedReason}` : ""}
                          </span>
                        ) : (
                          <Badge variant="success">Active</Badge>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}

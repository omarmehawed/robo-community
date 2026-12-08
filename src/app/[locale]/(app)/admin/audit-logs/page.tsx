import { Activity, ShieldAlert } from "lucide-react";
import { type Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { EmptyState, PageHeader } from "@/components/shared";
import { Alert, Badge, Button, Card, CardContent, Input } from "@/components/ui";
import { getAdminCopy } from "@/content/admin/copy";
import { formatDate, isSupportedLocale } from "@/i18n";
import { queryAuditLogs } from "@/modules/admin-server";
import { getCurrentAuthContext } from "@/modules/auth-server";
import { hasPermission, PERMISSIONS } from "@/modules/rbac";

export const dynamic = "force-dynamic";

interface AuditLogsPageProps {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ action?: string; result?: string; search?: string; page?: string }>;
}

export async function generateMetadata({ params }: AuditLogsPageProps): Promise<Metadata> {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) return {};
  const copy = getAdminCopy(locale);
  return {
    title: `${copy.audit.title} — ${copy.brandTitle}`,
    robots: { index: false, follow: false },
  };
}

export default async function AdminAuditLogsPage({ params, searchParams }: AuditLogsPageProps) {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) notFound();

  const authCtx = await getCurrentAuthContext();
  if (!authCtx) redirect(`/${locale}/login?next=/${locale}/admin/audit-logs`);

  const copy = getAdminCopy(locale);

  if (!hasPermission(authCtx, PERMISSIONS.SYSTEM_AUDIT_LOGS_VIEW)) {
    return (
      <div className="mx-auto max-w-4xl">
        <Alert variant="danger">
          <ShieldAlert className="me-2 inline h-4 w-4" aria-hidden="true" />
          You do not have permission to view audit logs.
        </Alert>
      </div>
    );
  }

  const sp = await searchParams;
  const actionFilter = sp.action ?? "ALL";
  const resultFilter =
    sp.result === "SUCCESS" || sp.result === "FAILURE" || sp.result === "DENIED"
      ? sp.result
      : "ALL";
  const search = sp.search ?? "";
  const page = Math.max(1, Number(sp.page ?? "1") || 1);

  const data = await queryAuditLogs(authCtx, {
    action: actionFilter,
    result: resultFilter,
    search,
    page,
    pageSize: 20,
  });

  const buildPageHref = (targetPage: number) => {
    const q = new URLSearchParams();
    if (actionFilter !== "ALL") q.set("action", actionFilter);
    if (resultFilter !== "ALL") q.set("result", resultFilter);
    if (search) q.set("search", search);
    q.set("page", String(targetPage));
    return `/${locale}/admin/audit-logs?${q.toString()}`;
  };

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-6">
      <PageHeader title={copy.audit.title} description={copy.audit.subtitle} />

      <Alert variant="info">{copy.audit.immutableNotice}</Alert>

      {/* Filter Bar */}
      <Card>
        <CardContent className="p-4">
          <form
            method="GET"
            className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,0.8fr)_auto]"
          >
            <Input name="search" defaultValue={search} placeholder={copy.audit.searchPlaceholder} />

            <select
              name="action"
              defaultValue={actionFilter}
              className="border-border bg-background text-foreground h-10 rounded-md border px-3 text-sm"
            >
              <option value="ALL">{copy.audit.allActions}</option>
              {data.distinctActions.map((act) => (
                <option key={act} value={act}>
                  {act}
                </option>
              ))}
            </select>

            <select
              name="result"
              defaultValue={resultFilter}
              className="border-border bg-background text-foreground h-10 rounded-md border px-3 text-sm"
            >
              <option value="ALL">{copy.audit.allResults}</option>
              <option value="SUCCESS">SUCCESS</option>
              <option value="FAILURE">FAILURE</option>
              <option value="DENIED">DENIED</option>
            </select>

            <div className="flex items-center gap-2">
              <Button type="submit" variant="primary" size="sm">
                {copy.audit.applyFilters}
              </Button>
              <Button asChild variant="outline" size="sm">
                <Link href={`/${locale}/admin/audit-logs`}>{copy.audit.resetFilters}</Link>
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Audit Log Records */}
      {data.items.length === 0 ? (
        <EmptyState
          icon={<Activity className="h-5 w-5" />}
          title={copy.audit.emptyTitle}
          description={copy.audit.emptyDescription}
        />
      ) : (
        <Card className="overflow-hidden">
          <div className="max-h-[540px] overflow-x-auto overflow-y-auto">
            <table className="w-full border-collapse text-start text-sm">
              <thead className="sticky top-0 z-10">
                <tr className="border-border bg-surface-secondary border-b text-xs uppercase">
                  <th className="text-muted-foreground px-4 py-3 font-semibold">
                    {copy.audit.colTime}
                  </th>
                  <th className="text-muted-foreground px-4 py-3 font-semibold">
                    {copy.audit.colActor}
                  </th>
                  <th className="text-muted-foreground px-4 py-3 font-semibold">
                    {copy.audit.colAction}
                  </th>
                  <th className="text-muted-foreground px-4 py-3 font-semibold">
                    {copy.audit.colTarget}
                  </th>
                  <th className="text-muted-foreground px-4 py-3 font-semibold">
                    {copy.audit.colResult}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-border divide-y">
                {data.items.map((item) => (
                  <tr key={item.id} className="hover:bg-surface-secondary/50">
                    <td className="text-muted-foreground px-4 py-3 whitespace-nowrap">
                      {formatDate(item.createdAt.toISOString(), locale)}
                    </td>
                    <td className="text-brand-primary px-4 py-3 font-medium">
                      {item.actorUsername ? `@${item.actorUsername}` : copy.audit.systemActor}
                    </td>
                    <td className="type-mono text-brand-primary px-4 py-3 text-xs font-semibold">
                      {item.action}
                    </td>
                    <td className="text-muted-foreground px-4 py-3 text-xs">
                      {item.targetType ? `${item.targetType}` : "—"}
                      {item.targetId ? ` · ${item.targetId}` : ""}
                    </td>
                    <td className="px-4 py-3">
                      <Badge
                        variant={
                          item.result === "SUCCESS"
                            ? "success"
                            : item.result === "DENIED"
                              ? "warning"
                              : "danger"
                        }
                      >
                        {item.result}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="border-border flex items-center justify-between border-t px-4 py-3 text-sm">
            <span className="text-muted-foreground">
              {copy.audit.pageOf} {data.page} / {data.totalPages} ({data.totalCount})
            </span>
            <div className="flex items-center gap-2">
              {data.page > 1 ? (
                <Button asChild variant="outline" size="sm">
                  <Link href={buildPageHref(data.page - 1)}>{copy.audit.previousPage}</Link>
                </Button>
              ) : null}
              {data.page < data.totalPages ? (
                <Button asChild variant="outline" size="sm">
                  <Link href={buildPageHref(data.page + 1)}>{copy.audit.nextPage}</Link>
                </Button>
              ) : null}
            </div>
          </div>
        </Card>
      )}
    </div>
  );
}

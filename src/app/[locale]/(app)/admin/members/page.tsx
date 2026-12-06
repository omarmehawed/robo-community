import { ShieldAlert, Users } from "lucide-react";
import { type Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Grid } from "@/components/layouts";
import { EmptyState, PageHeader } from "@/components/shared";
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
import { formatDate, isSupportedLocale } from "@/i18n";
import { getCurrentAuthContext } from "@/modules/auth-server";
import { listCommitteesWithStats, listMembers } from "@/modules/members-server";
import { hasPermission, PERMISSIONS } from "@/modules/rbac";
import { CreateMemberForm } from "./_components/create-member-form";

export const dynamic = "force-dynamic";

interface AdminMembersPageProps {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ search?: string; committee?: string; status?: string; page?: string }>;
}

export async function generateMetadata({ params }: AdminMembersPageProps): Promise<Metadata> {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) return {};
  return {
    title: locale === "ar" ? "إدارة الأعضاء — إدارة روبو" : "Members Management — ROBO Admin",
    robots: { index: false, follow: false },
  };
}

export default async function AdminMembersPage({ params, searchParams }: AdminMembersPageProps) {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) notFound();
  const isAr = locale === "ar";

  const authCtx = await getCurrentAuthContext();
  if (!authCtx) redirect(`/${locale}/login?next=/${locale}/admin/members`);

  const canViewAll = hasPermission(authCtx, PERMISSIONS.MEMBERS_PROFILE_VIEW_ALL);
  const canViewCommittee = hasPermission(authCtx, PERMISSIONS.MEMBERS_PROFILE_VIEW_COMMITTEE);
  if (!canViewAll && !canViewCommittee) {
    return (
      <div className="mx-auto max-w-4xl">
        <Alert variant="danger">
          <ShieldAlert className="me-2 inline h-4 w-4" aria-hidden="true" />
          {isAr
            ? "لا تملك صلاحية عرض سجلات الأعضاء."
            : "You do not have permission to view member records."}
        </Alert>
      </div>
    );
  }

  const sp = await searchParams;
  const search = sp.search ?? "";
  const committeeSlug = sp.committee ?? "ALL";
  const statusFilter =
    sp.status === "ACTIVE" || sp.status === "INACTIVE" || sp.status === "ALUMNI"
      ? sp.status
      : "ALL";
  const page = Math.max(1, Number(sp.page ?? "1") || 1);

  const [data, committees] = await Promise.all([
    listMembers(authCtx, {
      search,
      committeeSlug,
      status: statusFilter,
      page,
      pageSize: 20,
    }),
    listCommitteesWithStats(authCtx),
  ]);

  const canCreate = hasPermission(authCtx, PERMISSIONS.MEMBERS_RECORD_CREATE);

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-6">
      <PageHeader
        title={isAr ? "إدارة الأعضاء" : "Members Management"}
        description={
          isAr
            ? "سجلات الأعضاء الخاصة، وتعيينات اللجان، ودورة العضوية (نشط، غير نشط، خريج)."
            : "Private member records, active committee memberships, and membership lifecycle (Active, Inactive, Alumni)."
        }
      />

      {/* Summary Counts */}
      <Grid cols={3} gap="medium">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-muted-foreground text-xs font-semibold uppercase">
              {isAr ? "الأعضاء النشطون" : "Active Members"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="type-display-sm type-mono text-brand-primary">{data.summary.active}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-muted-foreground text-xs font-semibold uppercase">
              {isAr ? "غير النشطين" : "Inactive Members"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="type-display-sm type-mono text-brand-primary">{data.summary.inactive}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-muted-foreground text-xs font-semibold uppercase">
              {isAr ? "الخريجون" : "Alumni"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="type-display-sm type-mono text-brand-primary">{data.summary.alumni}</p>
          </CardContent>
        </Card>
      </Grid>

      {canCreate ? <CreateMemberForm locale={locale} committees={committees} /> : null}

      {/* Search & Filters */}
      <Card>
        <CardContent className="p-4">
          <form
            method="GET"
            className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,0.8fr)_auto]"
          >
            <Input
              name="search"
              defaultValue={search}
              placeholder={
                isAr
                  ? "ابحث بالاسم أو رقم العضوية أو اسم المستخدم..."
                  : "Search name, ID, or username..."
              }
            />
            <select
              name="committee"
              defaultValue={committeeSlug}
              className="border-border bg-background text-foreground h-10 rounded-md border px-3 text-sm"
            >
              <option value="ALL">{isAr ? "جميع اللجان" : "All Committees"}</option>
              {committees.map((c) => (
                <option key={c.slug} value={c.slug}>
                  {c.code} — {isAr ? c.nameAr : c.nameEn}
                </option>
              ))}
            </select>
            <select
              name="status"
              defaultValue={statusFilter}
              className="border-border bg-background text-foreground h-10 rounded-md border px-3 text-sm"
            >
              <option value="ALL">{isAr ? "جميع الحالات" : "All Statuses"}</option>
              <option value="ACTIVE">ACTIVE</option>
              <option value="INACTIVE">INACTIVE</option>
              <option value="ALUMNI">ALUMNI</option>
            </select>
            <div className="flex items-center gap-2">
              <Button type="submit" variant="primary" size="sm">
                {isAr ? "تصفية" : "Filter"}
              </Button>
              <Button asChild variant="outline" size="sm">
                <Link href={`/${locale}/admin/members`}>{isAr ? "إعادة ضبط" : "Reset"}</Link>
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Members Table / Mobile Cards */}
      {data.items.length === 0 ? (
        <EmptyState
          icon={<Users className="h-5 w-5" />}
          title={isAr ? "لا توجد سجلات أعضاء مطابقة" : "No member records found"}
          description={
            isAr
              ? "أضف أول عضو أو عدّل معايير التصفية."
              : "Add a member record above or adjust your search filters."
          }
        />
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-start text-sm">
              <thead>
                <tr className="border-border bg-surface-secondary border-b text-xs uppercase">
                  <th className="text-muted-foreground px-4 py-3 font-semibold">
                    {isAr ? "رقم العضوية" : "Member ID"}
                  </th>
                  <th className="text-muted-foreground px-4 py-3 font-semibold">
                    {isAr ? "الاسم الكامل" : "Full Name"}
                  </th>
                  <th className="text-muted-foreground px-4 py-3 font-semibold">
                    {isAr ? "اللجنة" : "Committee"}
                  </th>
                  <th className="text-muted-foreground px-4 py-3 font-semibold">
                    {isAr ? "الحالة" : "Status"}
                  </th>
                  <th className="text-muted-foreground px-4 py-3 font-semibold">
                    {isAr ? "تاريخ الانضمام" : "Joined"}
                  </th>
                  <th className="text-muted-foreground px-4 py-3 text-end font-semibold">
                    {isAr ? "إجراء" : "Action"}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-border divide-y">
                {data.items.map((m) => (
                  <tr key={m.id} className="hover:bg-surface-secondary/50">
                    <td className="type-mono text-brand-primary px-4 py-3 text-xs font-semibold">
                      {m.memberCode}
                    </td>
                    <td className="px-4 py-3">
                      <p className="text-brand-primary font-semibold">
                        {isAr ? m.fullNameAr : m.fullNameEn}
                      </p>
                      {m.username ? (
                        <p className="type-mono text-muted-foreground text-xs">@{m.username}</p>
                      ) : null}
                    </td>
                    <td className="px-4 py-3">
                      {m.activeCommittee ? (
                        <Badge variant="accent">{m.activeCommittee.code}</Badge>
                      ) : (
                        <span className="text-muted-foreground text-xs">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <Badge
                        variant={
                          m.status === "ACTIVE"
                            ? "success"
                            : m.status === "ALUMNI"
                              ? "primary"
                              : "neutral"
                        }
                      >
                        {m.status}
                      </Badge>
                    </td>
                    <td className="text-muted-foreground px-4 py-3 whitespace-nowrap">
                      {formatDate(m.joinedAt.toISOString(), locale)}
                    </td>
                    <td className="px-4 py-3 text-end">
                      <Button asChild variant="outline" size="sm">
                        <Link href={`/${locale}/admin/members/${m.id}`}>
                          {isAr ? "عرض الملف" : "View Profile"}
                        </Link>
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}

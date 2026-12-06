import { ShieldAlert, UserPlus } from "lucide-react";
import { type Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Grid } from "@/components/layouts";
import { EmptyState, PageHeader } from "@/components/shared";
import { Alert, Badge, Button, Card, CardContent, CardHeader, CardTitle } from "@/components/ui";
import { formatDate, isSupportedLocale } from "@/i18n";
import { getCurrentAuthContext } from "@/modules/auth-server";
import { hasPermission, PERMISSIONS } from "@/modules/rbac";
import { getRecruitmentDashboardData } from "@/modules/recruitment-server";
import { CreateCycleForm, CycleStatusForm } from "./_components/recruitment-forms";

export const dynamic = "force-dynamic";

interface AdminRecruitmentPageProps {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ cycleId?: string; status?: string }>;
}

export async function generateMetadata({ params }: AdminRecruitmentPageProps): Promise<Metadata> {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) return {};
  return {
    title: locale === "ar" ? "إدارة التقديم والقبول — إدارة روبو" : "Recruitment — ROBO Admin",
    robots: { index: false, follow: false },
  };
}

export default async function AdminRecruitmentPage({
  params,
  searchParams,
}: AdminRecruitmentPageProps) {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) notFound();
  const isAr = locale === "ar";

  const authCtx = await getCurrentAuthContext();
  if (!authCtx) redirect(`/${locale}/login?next=/${locale}/admin/recruitment`);

  if (!hasPermission(authCtx, PERMISSIONS.RECRUITMENT_CYCLES_VIEW)) {
    return (
      <div className="mx-auto max-w-4xl">
        <Alert variant="danger">
          <ShieldAlert className="me-2 inline h-4 w-4" aria-hidden="true" />
          {isAr
            ? "لا تملك صلاحية عرض وحدة التقديم والقبول."
            : "You do not have permission to view Recruitment Management."}
        </Alert>
      </div>
    );
  }

  const sp = await searchParams;
  const data = await getRecruitmentDashboardData(authCtx);
  const filteredApps = data.applications.filter((a) => {
    if (sp.cycleId && a.cycleId !== sp.cycleId) return false;
    if (sp.status && a.status !== sp.status) return false;
    return true;
  });

  const canManageCycles = hasPermission(authCtx, PERMISSIONS.RECRUITMENT_CYCLES_MANAGE);

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-6">
      <PageHeader
        title={isAr ? "إدارة التقديم والقبول" : "Recruitment Management"}
        description={
          isAr
            ? "إدارة دورات التقديم، مراجعة الطلبات، تقييم المتقدمين، جدولة المقابلات، وضم المقبولين إلى سجل الأعضاء."
            : "Manage recruitment cycles, review applications, record evaluations, schedule interviews, and onboard accepted applicants."
        }
      />

      {/* Real Summary Stats */}
      <Grid cols={4} gap="medium">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-muted-foreground text-xs font-semibold uppercase">
              {isAr ? "إجمالي الطلبات" : "Total Applications"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="type-heading-lg text-brand-primary">{data.stats.totalApplications}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-muted-foreground text-xs font-semibold uppercase">
              {isAr ? "المقبولون" : "Accepted"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="type-heading-lg text-success">{data.stats.accepted}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-muted-foreground text-xs font-semibold uppercase">
              {isAr ? "قيد المراجعة" : "Under Review"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="type-heading-lg text-brand-accent">{data.stats.underReview}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-muted-foreground text-xs font-semibold uppercase">
              {isAr ? "الدورات المفتوحة" : "Active Cycles"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="type-heading-lg text-brand-primary">{data.stats.activeCycles}</p>
          </CardContent>
        </Card>
      </Grid>

      {/* Recruitment Cycles */}
      <Card>
        <CardHeader>
          <CardTitle>{isAr ? "دورات التقديم" : "Recruitment Cycles"}</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-6">
          {data.cycles.length === 0 ? (
            <EmptyState
              icon={<UserPlus className="h-6 w-6" />}
              title={isAr ? "لا توجد دورات تقديم بعد" : "No recruitment cycles yet"}
              description={
                isAr
                  ? "أنشئ دورة تقديم جديدة وافتحها للسماح بتقديم الطلبات العامة."
                  : "Create a recruitment cycle and open it to accept public applications."
              }
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-start text-sm">
                <thead>
                  <tr className="border-border text-muted-foreground border-b text-xs uppercase">
                    <th className="py-2 pe-4 text-start">{isAr ? "الدورة" : "Cycle"}</th>
                    <th className="py-2 pe-4 text-start">{isAr ? "الحالة" : "Status"}</th>
                    <th className="py-2 pe-4 text-start">{isAr ? "النافذة الزمنية" : "Window"}</th>
                    <th className="py-2 text-start">{isAr ? "إدارة الحالة" : "Manage Status"}</th>
                  </tr>
                </thead>
                <tbody>
                  {data.cycles.map((c) => (
                    <tr key={c.id} className="border-border border-b last:border-0">
                      <td className="py-3 pe-4">
                        <div className="text-brand-primary font-semibold">
                          {isAr ? c.titleAr : c.titleEn}
                        </div>
                        <div className="text-muted-foreground text-xs">/{c.slug}</div>
                      </td>
                      <td className="py-3 pe-4">
                        <Badge
                          variant={
                            c.status === "OPEN"
                              ? "success"
                              : c.status === "DRAFT"
                                ? "neutral"
                                : "accent"
                          }
                        >
                          {c.status}
                        </Badge>
                      </td>
                      <td className="text-muted-foreground py-3 pe-4 text-xs">
                        {formatDate(c.opensAt, locale)} → {formatDate(c.closesAt, locale)}
                      </td>
                      <td className="py-3">
                        {canManageCycles ? (
                          <CycleStatusForm
                            locale={locale}
                            cycleId={c.id}
                            currentStatus={c.status}
                          />
                        ) : (
                          <span className="text-muted-foreground text-xs">—</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {canManageCycles ? (
            <div className="border-border border-t pt-5">
              <h3 className="type-heading-sm text-brand-primary mb-3">
                {isAr ? "إنشاء دورة تقديم جديدة" : "Create New Recruitment Cycle"}
              </h3>
              <CreateCycleForm locale={locale} />
            </div>
          ) : null}
        </CardContent>
      </Card>

      {/* Applications Table */}
      <Card>
        <CardHeader>
          <CardTitle>{isAr ? "طلبات التقديم" : "Applications"}</CardTitle>
        </CardHeader>
        <CardContent>
          {filteredApps.length === 0 ? (
            <EmptyState
              icon={<UserPlus className="h-6 w-6" />}
              title={isAr ? "لا توجد طلبات تقديم" : "No applications yet"}
              description={
                isAr
                  ? "ستظهر طلبات المتقدمين هنا بمجرد إرسالها عبر صفحة الانضمام."
                  : "Submitted applications will appear here once candidates apply during an open cycle."
              }
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-start text-sm">
                <thead>
                  <tr className="border-border text-muted-foreground border-b text-xs uppercase">
                    <th className="py-2 pe-4 text-start">{isAr ? "المتقدم" : "Applicant"}</th>
                    <th className="py-2 pe-4 text-start">{isAr ? "الدورة" : "Cycle"}</th>
                    <th className="py-2 pe-4 text-start">
                      {isAr ? "اللجنة المفضلة" : "Committee"}
                    </th>
                    <th className="py-2 pe-4 text-start">{isAr ? "الحالة" : "Status"}</th>
                    <th className="py-2 pe-4 text-start">{isAr ? "التاريخ" : "Submitted"}</th>
                    <th className="py-2 text-start">{isAr ? "الإجراء" : "Action"}</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredApps.map((app) => (
                    <tr key={app.id} className="border-border border-b last:border-0">
                      <td className="py-3 pe-4">
                        <div className="text-brand-primary font-semibold">
                          {app.applicantFullName}
                        </div>
                        <div className="text-muted-foreground text-xs">{app.applicantEmail}</div>
                      </td>
                      <td className="py-3 pe-4 text-xs">
                        {isAr ? app.cycle.titleAr : app.cycle.titleEn}
                      </td>
                      <td className="py-3 pe-4 text-xs">
                        {app.preferredCommittee
                          ? isAr
                            ? app.preferredCommittee.nameAr
                            : app.preferredCommittee.nameEn
                          : "—"}
                      </td>
                      <td className="py-3 pe-4">
                        <Badge
                          variant={
                            app.status === "ACCEPTED"
                              ? "success"
                              : app.status === "REJECTED"
                                ? "danger"
                                : "accent"
                          }
                        >
                          {app.status}
                        </Badge>
                        {app.onboardedMemberId ? (
                          <Badge variant="neutral" className="ms-1">
                            {isAr ? "تم الضم" : "Onboarded"}
                          </Badge>
                        ) : null}
                      </td>
                      <td className="text-muted-foreground py-3 pe-4 text-xs">
                        {formatDate(app.createdAt, locale)}
                      </td>
                      <td className="py-3">
                        <Button asChild size="sm" variant="outline">
                          <Link href={`/${locale}/admin/recruitment/applications/${app.id}`}>
                            {isAr ? "مراجعة" : "Review"}
                          </Link>
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

import { ShieldAlert, Trophy } from "lucide-react";
import { type Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Grid } from "@/components/layouts";
import { EmptyState, PageHeader } from "@/components/shared";
import { Alert, Badge, Button, Card, CardContent, CardHeader, CardTitle } from "@/components/ui";
import { formatDate, isSupportedLocale } from "@/i18n";
import { getCurrentAuthContext } from "@/modules/auth-server";
import { getAdminCompetitionsDashboardData } from "@/modules/competitions-server";
import { hasPermission, PERMISSIONS } from "@/modules/rbac";
import { CreateCompetitionForm } from "./_components/competitions-forms";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ status?: string; category?: string; page?: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) return {};
  return {
    title:
      locale === "ar" ? "إدارة المسابقات — إدارة روبو" : "Competitions Management — ROBO Admin",
    robots: { index: false, follow: false },
  };
}

export default async function AdminCompetitionsPage({ params, searchParams }: PageProps) {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) notFound();
  const isAr = locale === "ar";

  const authCtx = await getCurrentAuthContext();
  if (!authCtx) redirect(`/${locale}/login?next=/${locale}/admin/competitions`);

  if (!hasPermission(authCtx, PERMISSIONS.COMPETITIONS_VIEW_ALL)) {
    return (
      <div className="mx-auto max-w-4xl">
        <Alert variant="danger">
          <ShieldAlert className="me-2 inline h-4 w-4" aria-hidden="true" />
          {isAr
            ? "لا تملك صلاحية عرض وحدة إدارة المسابقات."
            : "You do not have permission to view Competitions Management."}
        </Alert>
      </div>
    );
  }

  const sp = await searchParams;
  const data = await getAdminCompetitionsDashboardData(authCtx, {
    ...(sp.status ? { status: sp.status } : {}),
    ...(sp.category ? { category: sp.category } : {}),
    page: Math.max(1, Number(sp.page ?? "1") || 1),
  });

  const canCreate = hasPermission(authCtx, PERMISSIONS.COMPETITIONS_CREATE);

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-6">
      <PageHeader
        title={isAr ? "إدارة المسابقات" : "Competitions Management"}
        description={
          isAr
            ? "إدارة المسابقات المستقلة عن الفعاليات، المشاركات الفردية والفرق، المراحل، التسليمات الخاصة، والنتائج الموثّقة."
            : "Independent competitions lifecycle, individual & team participation, optional stages, private R2 submissions, and verified results."
        }
      />

      {/* Storage Status Banner */}
      {!data.storageStatus.configured ? (
        <Alert variant="info">
          {isAr
            ? "ملاحظة التخزين: متغيرات Cloudflare R2 غير مهيأة بعد في هذه البيئة. التسليمات بالروابط الخارجية تعمل بالكامل، وتُفعّل المرفقات الخاصة فور ضبط R2_*."
            : "Storage status: Cloudflare R2 (R2_*) is not configured in this environment yet. Private file attachments activate automatically once R2 credentials are set; validated external links remain available."}
        </Alert>
      ) : null}

      {/* Real DB Overview KPIs */}
      <Grid cols={4} gap="medium">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-muted-foreground text-xs uppercase">
              {isAr ? "إجمالي المسابقات" : "Total Competitions"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="type-heading-lg text-brand-primary">{data.stats.totalCompetitions}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-muted-foreground text-xs uppercase">
              {isAr ? "المسابقات النشطة" : "Active / Open"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="type-heading-lg text-brand-accent">{data.stats.activeCompetitions}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-muted-foreground text-xs uppercase">
              {isAr ? "المشاركون / الفرق" : "Participants / Teams"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="type-heading-lg text-brand-secondary">
              {data.stats.totalParticipants} / {data.stats.totalTeams}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-muted-foreground text-xs uppercase">
              {isAr ? "النتائج المعتمدة" : "Approved Results"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="type-heading-lg text-success">{data.stats.approvedResults}</p>
          </CardContent>
        </Card>
      </Grid>

      {canCreate ? (
        <Card>
          <CardHeader>
            <CardTitle>{isAr ? "إنشاء مسابقة جديدة" : "Create New Competition"}</CardTitle>
          </CardHeader>
          <CardContent>
            <CreateCompetitionForm locale={locale} committees={data.committees} />
          </CardContent>
        </Card>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle>{isAr ? "جميع المسابقات" : "All Competitions"}</CardTitle>
        </CardHeader>
        <CardContent>
          {data.competitions.length === 0 ? (
            <EmptyState
              icon={<Trophy className="h-6 w-6" />}
              title={isAr ? "لا توجد مسابقات بعد" : "No competitions yet"}
              description={
                isAr
                  ? "أنشئ أول مسابقة لإدارة المشاركات والفرق والمراحل والنتائج."
                  : "Create your first competition to manage participation, teams, stages, and verified results."
              }
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-start text-sm">
                <thead>
                  <tr className="border-border text-muted-foreground border-b text-xs uppercase">
                    <th className="py-2 pe-4 text-start">{isAr ? "المسابقة" : "Competition"}</th>
                    <th className="py-2 pe-4 text-start">{isAr ? "التاريخ" : "Starts"}</th>
                    <th className="py-2 pe-4 text-start">{isAr ? "الحالة" : "Status"}</th>
                    <th className="py-2 pe-4 text-start">{isAr ? "المشاركات" : "Entries"}</th>
                    <th className="py-2 text-start">{isAr ? "إدارة" : "Manage"}</th>
                  </tr>
                </thead>
                <tbody>
                  {data.competitions.map((comp) => (
                    <tr key={comp.id} className="border-border border-b last:border-0">
                      <td className="py-3 pe-4">
                        <div className="text-brand-primary font-semibold">
                          {isAr ? comp.titleAr : comp.titleEn}
                        </div>
                        <div className="text-muted-foreground text-xs">
                          /{comp.slug} · {comp.category} · {comp.participationMode}
                        </div>
                      </td>
                      <td className="text-muted-foreground py-3 pe-4 text-xs">
                        {formatDate(comp.startsAt, locale)}
                      </td>
                      <td className="py-3 pe-4">
                        <Badge
                          variant={
                            comp.status === "REGISTRATION_OPEN" || comp.status === "ONGOING"
                              ? "success"
                              : comp.status === "CANCELLED"
                                ? "danger"
                                : "neutral"
                          }
                        >
                          {comp.status}
                        </Badge>
                        {comp.isPublic ? (
                          <Badge variant="accent" className="ms-1">
                            {isAr ? "عام" : "Public"}
                          </Badge>
                        ) : null}
                      </td>
                      <td className="py-3 pe-4 text-xs">
                        {comp._count.participations} {isAr ? "مشارك" : "entries"} ·{" "}
                        {comp._count.teams} {isAr ? "فرق" : "teams"}
                      </td>
                      <td className="py-3">
                        <Button asChild size="sm" variant="outline">
                          <Link href={`/${locale}/admin/competitions/${comp.id}`}>
                            {isAr ? "فتح المسابقة" : "Manage"}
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

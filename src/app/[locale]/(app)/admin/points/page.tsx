import { Award, ShieldAlert } from "lucide-react";
import { type Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Grid } from "@/components/layouts";
import { EmptyState, PageHeader } from "@/components/shared";
import { Alert, Badge, Card, CardContent, CardHeader, CardTitle } from "@/components/ui";
import { formatDate, isSupportedLocale } from "@/i18n";
import { getCurrentAuthContext } from "@/modules/auth-server";
import { getAdminPointsDashboardData } from "@/modules/points-server";
import { hasPermission, PERMISSIONS } from "@/modules/rbac";
import {
  CorrectionDialog,
  CreateAchievementDialog,
  RankConfigForm,
  ReviewAchievementForm,
  ReviewPointsForm,
  SubmitPointsDialog,
} from "./_components/points-forms";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) return {};
  return {
    title:
      locale === "ar"
        ? "النقاط والرتب والإنجازات — إدارة روبو"
        : "Points, Ranks & Achievements — ROBO Admin",
    robots: { index: false, follow: false },
  };
}

export default async function AdminPointsPage({ params }: PageProps) {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) notFound();
  const isAr = locale === "ar";

  const authCtx = await getCurrentAuthContext();
  if (!authCtx) redirect(`/${locale}/login?next=/${locale}/admin/points`);

  if (!hasPermission(authCtx, PERMISSIONS.POINTS_VIEW)) {
    return (
      <div className="mx-auto max-w-4xl">
        <Alert variant="danger">
          <ShieldAlert className="me-2 inline h-4 w-4" aria-hidden="true" />
          {isAr
            ? "لا تملك صلاحية عرض وحدة النقاط والرتب."
            : "You do not have permission to view Points, Ranks & Achievements."}
        </Alert>
      </div>
    );
  }

  const data = await getAdminPointsDashboardData(authCtx);
  const canSubmit = hasPermission(authCtx, PERMISSIONS.POINTS_SUBMIT);
  const canApprove = hasPermission(authCtx, PERMISSIONS.POINTS_APPROVE);
  const canManageAchievements =
    hasPermission(authCtx, PERMISSIONS.ACHIEVEMENTS_CREATE) ||
    hasPermission(authCtx, PERMISSIONS.ACHIEVEMENTS_MANAGE);

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-6">
      <PageHeader
        title={isAr ? "النقاط والرتب والإنجازات" : "Points, Ranks & Achievements"}
        description={
          isAr
            ? "سجل النقاط الموحد مدى الحياة (مع معاملات تصحيح تعويضية فقط)، وتكوين الرتب القابل للتعديل، واعتماد الإنجازات."
            : "Immutable lifetime Points ledger with compensating corrections, configurable rank thresholds, and achievement approvals."
        }
        actions={canSubmit ? <SubmitPointsDialog locale={locale} members={data.members} /> : null}
      />

      <Grid cols={4} gap="medium">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-muted-foreground text-xs font-semibold uppercase">
              {isAr ? "النقاط المعتمدة" : "Approved Points"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="type-heading-lg text-brand-primary">{data.stats.totalApprovedPoints}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-muted-foreground text-xs font-semibold uppercase">
              {isAr ? "بانتظار الاعتماد" : "Pending Queue"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="type-heading-lg text-brand-accent">{data.stats.pendingCount}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-muted-foreground text-xs font-semibold uppercase">
              {isAr ? "نقاط معلّقة" : "Pending Points"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="type-heading-lg text-brand-secondary">{data.stats.totalPendingPoints}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-muted-foreground text-xs font-semibold uppercase">
              {isAr ? "الإنجازات المعتمدة" : "Approved Achievements"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="type-heading-lg text-success">{data.stats.approvedAchievements}</p>
          </CardContent>
        </Card>
      </Grid>

      {/* Ledger Table */}
      <Card>
        <CardHeader>
          <CardTitle>{isAr ? "سجل النقاط الموحد" : "Immutable Points Ledger"}</CardTitle>
        </CardHeader>
        <CardContent>
          {data.transactions.length === 0 ? (
            <EmptyState
              icon={<Award className="h-6 w-6" />}
              title={isAr ? "لا توجد معاملات نقاط بعد" : "No point transactions yet"}
              description={
                isAr
                  ? "ستظهر المعاملات هنا من المهام أو الحضور أو الإدخالات اليدوية."
                  : "Transactions from manual awards, approved tasks, and verified attendance will appear here."
              }
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-start text-sm">
                <thead>
                  <tr className="border-border text-muted-foreground border-b text-xs uppercase">
                    <th className="py-2 pe-4 text-start">{isAr ? "العضو" : "Member"}</th>
                    <th className="py-2 pe-4 text-start">{isAr ? "النقاط" : "Amount"}</th>
                    <th className="py-2 pe-4 text-start">{isAr ? "المصدر" : "Source"}</th>
                    <th className="py-2 pe-4 text-start">{isAr ? "السبب" : "Reason"}</th>
                    <th className="py-2 pe-4 text-start">{isAr ? "الحالة" : "Status"}</th>
                    <th className="py-2 text-start">{isAr ? "الإجراء" : "Action"}</th>
                  </tr>
                </thead>
                <tbody>
                  {data.transactions.map((t) => (
                    <tr key={t.id} className="border-border border-b last:border-0">
                      <td className="py-3 pe-4">
                        <div className="text-brand-primary font-semibold">
                          {t.member
                            ? isAr
                              ? t.member.fullNameAr
                              : t.member.fullNameEn
                            : t.memberId}
                        </div>
                        <div className="text-muted-foreground text-xs">
                          {formatDate(t.createdAt, locale)}
                        </div>
                      </td>
                      <td className="py-3 pe-4 font-bold">
                        {t.amount > 0 ? `+${t.amount}` : t.amount}
                      </td>
                      <td className="py-3 pe-4 text-xs">
                        {t.source} ({t.type})
                      </td>
                      <td className="py-3 pe-4 text-xs">{t.reason}</td>
                      <td className="py-3 pe-4">
                        <Badge
                          variant={
                            t.status === "APPROVED"
                              ? "success"
                              : t.status === "REJECTED"
                                ? "danger"
                                : "accent"
                          }
                        >
                          {t.status}
                        </Badge>
                      </td>
                      <td className="py-3">
                        {canApprove && t.status === "PENDING" ? (
                          <ReviewPointsForm locale={locale} transactionId={t.id} />
                        ) : canApprove && t.status === "APPROVED" && t.type !== "CORRECTION" ? (
                          <CorrectionDialog
                            locale={locale}
                            transactionId={t.id}
                            memberLabel={
                              t.member
                                ? isAr
                                  ? t.member.fullNameAr
                                  : t.member.fullNameEn
                                : t.memberId
                            }
                            originalAmount={t.amount}
                            originalReason={t.reason}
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
        </CardContent>
      </Card>

      {/* Rank Definitions */}
      <Card>
        <CardHeader>
          <CardTitle>{isAr ? "تكوين الرتب" : "Rank Definitions (Configurable)"}</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          {data.ranks.map((r) => (
            <div
              key={r.id}
              className="border-border flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3"
            >
              <div>
                <div className="text-brand-primary font-semibold">
                  {isAr ? r.nameAr : r.nameEn} ({r.key})
                </div>
                <div className="text-muted-foreground text-xs">
                  {isAr ? r.descriptionAr : r.descriptionEn}
                </div>
              </div>
              {canApprove ? (
                <RankConfigForm
                  locale={locale}
                  rankKey={r.key}
                  minApprovedPoints={r.minApprovedPoints}
                  requiredAchievementCount={r.requiredAchievementCount}
                  autoPromotionEnabled={r.autoPromotionEnabled}
                />
              ) : null}
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Achievements */}
      <Card>
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
          <CardTitle>{isAr ? "الإنجازات" : "Achievements Management"}</CardTitle>
          {canManageAchievements ? (
            <CreateAchievementDialog locale={locale} members={data.members} />
          ) : null}
        </CardHeader>
        <CardContent className="flex flex-col gap-6">
          {data.achievements.length === 0 ? (
            <p className="text-muted-foreground text-sm">
              {isAr ? "لا توجد إنجازات مسجلة بعد." : "No achievements recorded yet."}
            </p>
          ) : (
            <div className="flex flex-col gap-3">
              {data.achievements.map((a) => (
                <div
                  key={a.id}
                  className="border-border flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3"
                >
                  <div>
                    <div className="text-brand-primary font-semibold">
                      {isAr ? a.titleAr : a.titleEn}
                    </div>
                    <div className="text-muted-foreground text-xs">
                      {a.category} · {formatDate(a.achievedAt, locale)} ·{" "}
                      {a.isPublic ? (isAr ? "عام" : "Public") : isAr ? "داخلي" : "Internal"}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge
                      variant={
                        a.approvalStatus === "APPROVED"
                          ? "success"
                          : a.approvalStatus === "REJECTED"
                            ? "danger"
                            : "accent"
                      }
                    >
                      {a.approvalStatus}
                    </Badge>
                    {canManageAchievements ? (
                      <ReviewAchievementForm
                        locale={locale}
                        achievementId={a.id}
                        isPublic={a.isPublic}
                      />
                    ) : null}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

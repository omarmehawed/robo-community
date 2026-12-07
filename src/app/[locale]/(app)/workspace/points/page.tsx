import { Award, ShieldAlert } from "lucide-react";
import { type Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Grid } from "@/components/layouts";
import { EmptyState, PageHeader } from "@/components/shared";
import { Alert, Badge, Button, Card, CardContent, CardHeader, CardTitle } from "@/components/ui";
import { formatDate, isSupportedLocale } from "@/i18n";
import { getCurrentAuthContext } from "@/modules/auth-server";
import { getMemberOwnPointsData } from "@/modules/points-server";
import { hasPermission, PERMISSIONS } from "@/modules/rbac";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) return {};
  return {
    title: locale === "ar" ? "نقاطي ورتبتي — روبو" : "My Points & Rank — ROBO",
    robots: { index: false, follow: false },
  };
}

export default async function MemberWorkspacePointsPage({ params }: PageProps) {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) notFound();
  const isAr = locale === "ar";

  const authCtx = await getCurrentAuthContext();
  if (!authCtx) redirect(`/${locale}/login?next=/${locale}/workspace/points`);

  if (!hasPermission(authCtx, PERMISSIONS.POINTS_VIEW, { ownerUserId: authCtx.userId })) {
    return (
      <div className="mx-auto max-w-4xl p-6">
        <Alert variant="danger">
          <ShieldAlert className="me-2 inline h-4 w-4" aria-hidden="true" />
          {isAr ? "غير مصرح لك بعرض صفحة النقاط." : "You do not have permission to view points."}
        </Alert>
      </div>
    );
  }

  const data = await getMemberOwnPointsData(authCtx);

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6 p-6">
      <PageHeader
        title={isAr ? "نقاطي ورتبتي وإنجازاتي" : "My Points, Rank & Achievements"}
        description={
          isAr
            ? "سجل النقاط الشخصي مدى الحياة (قراءة فقط)."
            : "Your private lifetime points ledger, current rank, and personal achievements (read-only)."
        }
        actions={
          <Button asChild variant="outline" size="sm">
            <Link href={`/${locale}/workspace`}>{isAr ? "العودة لمساحة العضو" : "Workspace"}</Link>
          </Button>
        }
      />

      {!data.member ? (
        <Alert variant="info">
          {isAr
            ? "حسابك غير مرتبط بسجل عضو بعد."
            : "Your user account is not linked to a member record yet."}
        </Alert>
      ) : (
        <>
          <Grid cols={3} gap="medium">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-muted-foreground text-xs uppercase">
                  {isAr ? "النقاط المعتمدة" : "Approved Points"}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="type-heading-lg text-brand-primary">{data.approvedBalance}</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-muted-foreground text-xs uppercase">
                  {isAr ? "النقاط المعلّقة" : "Pending Points"}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="type-heading-lg text-brand-accent">{data.pendingBalance}</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-muted-foreground text-xs uppercase">
                  {isAr ? "الرتبة الحالية" : "Current Rank"}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="type-heading-lg text-brand-secondary">
                  {data.currentRank ? data.currentRank.rankKey : isAr ? "غير محددة" : "Unassigned"}
                </p>
              </CardContent>
            </Card>
          </Grid>

          <Card>
            <CardHeader>
              <CardTitle>{isAr ? "سجل النقاط" : "Points History"}</CardTitle>
            </CardHeader>
            <CardContent>
              {data.transactions.length === 0 ? (
                <EmptyState
                  icon={<Award className="h-6 w-6" />}
                  title={isAr ? "لا توجد معاملات بعد" : "No transactions yet"}
                  description={
                    isAr
                      ? "ستظهر نقاطك هنا عند إكمال المهام أو حضور الفعاليات."
                      : "Points from tasks, events, and awards will appear here."
                  }
                />
              ) : (
                <div className="flex flex-col gap-2">
                  {data.transactions.map((t) => (
                    <div
                      key={t.id}
                      className="border-border flex items-center justify-between rounded-lg border p-3 text-sm"
                    >
                      <div>
                        <div className="text-brand-primary font-medium">{t.reason}</div>
                        <div className="text-muted-foreground text-xs">
                          {t.source} · {formatDate(t.createdAt, locale)}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold">
                          {t.amount > 0 ? `+${t.amount}` : t.amount}
                        </span>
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
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}

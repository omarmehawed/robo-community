import { Lock, ShieldAlert, Trophy } from "lucide-react";
import { type Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { EmptyState, PageHeader } from "@/components/shared";
import { Alert, Badge, Button, Card, CardContent, CardHeader, CardTitle } from "@/components/ui";
import { formatDate, isSupportedLocale } from "@/i18n";
import { getCurrentAuthContext } from "@/modules/auth-server";
import { getMemberCompetitionsWorkspaceData } from "@/modules/competitions-server";
import { hasPermission, PERMISSIONS } from "@/modules/rbac";
import { MemberRegisterCompetitionButton } from "./_components/member-competition-forms";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) return {};
  return {
    title: locale === "ar" ? "مسابقاتي — روبو" : "My Competitions — ROBO",
    robots: { index: false, follow: false },
  };
}

export default async function MemberWorkspaceCompetitionsPage({ params }: PageProps) {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) notFound();
  const isAr = locale === "ar";

  const authCtx = await getCurrentAuthContext();
  if (!authCtx) redirect(`/${locale}/login?next=/${locale}/workspace/competitions`);

  if (!hasPermission(authCtx, PERMISSIONS.COMPETITIONS_VIEW, { ownerUserId: authCtx.userId })) {
    return (
      <div className="mx-auto max-w-4xl p-6">
        <Alert variant="danger">
          <ShieldAlert className="me-2 inline h-4 w-4" aria-hidden="true" />
          {isAr
            ? "غير مصرح لك بعرض المسابقات."
            : "You do not have permission to view competitions."}
        </Alert>
      </div>
    );
  }

  const data = await getMemberCompetitionsWorkspaceData(authCtx);

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6 p-6">
      <PageHeader
        title={isAr ? "المسابقات والمشاركات" : "My Competitions"}
        description={
          isAr
            ? "استعرض المسابقات المتاحة للتسجيل ومشاركاتك الفردية والفرق وتسليماتك."
            : "Browse open competitions, register where eligible, and track your participations and submissions."
        }
        actions={
          <Button asChild variant="outline" size="sm">
            <Link href={`/${locale}/workspace`}>{isAr ? "مساحة العضو" : "Workspace"}</Link>
          </Button>
        }
      />

      {!data.member ? (
        <Alert variant="info">
          {isAr
            ? "حسابك غير مرتبط بسجل عضو بعد."
            : "Your account is not linked to a member record yet."}
        </Alert>
      ) : (
        <>
          <Card>
            <CardHeader>
              <CardTitle>
                {isAr ? "المسابقات المفتوحة والقادمة" : "Open & Upcoming Competitions"}
              </CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              {data.openCompetitions.length === 0 ? (
                <EmptyState
                  icon={<Trophy className="h-6 w-6" />}
                  title={isAr ? "لا توجد مسابقات مفتوحة حالياً" : "No open competitions right now"}
                  description={
                    isAr
                      ? "ستظهر هنا المسابقات عند فتح التسجيل للأعضاء."
                      : "Competitions open for member participation will appear here."
                  }
                />
              ) : (
                data.openCompetitions.map((comp) => (
                  <div
                    key={comp.id}
                    className="border-border flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3"
                  >
                    <div>
                      <div className="text-brand-primary font-semibold">
                        {isAr ? comp.titleAr : comp.titleEn}
                      </div>
                      <div className="text-muted-foreground text-xs">
                        {comp.category} · {formatDate(comp.startsAt, locale)} ·{" "}
                        {comp.participationMode}
                      </div>
                    </div>
                    {comp.status === "REGISTRATION_OPEN" && comp.participationMode !== "TEAM" ? (
                      <MemberRegisterCompetitionButton locale={locale} competitionId={comp.id} />
                    ) : (
                      <Badge variant="neutral">{comp.status}</Badge>
                    )}
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{isAr ? "مشاركاتي" : "My Participations & Submissions"}</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              {data.myParticipations.length === 0 ? (
                <p className="text-muted-foreground text-sm">
                  {isAr
                    ? "لم تسجل في أي مسابقة بعد."
                    : "You have not participated in any competitions yet."}
                </p>
              ) : (
                data.myParticipations.map((p) => (
                  <div key={p.id} className="border-border rounded-lg border p-3 text-sm">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-brand-primary font-semibold">
                        {isAr ? p.competition.titleAr : p.competition.titleEn}
                      </span>
                      <Badge variant={p.approvalStatus === "APPROVED" ? "success" : "accent"}>
                        {p.participationStatus}
                      </Badge>
                    </div>
                    {p.submissions.length > 0 ? (
                      <div className="mt-2 flex flex-col gap-1 text-xs">
                        {p.submissions.map((sub) => (
                          <div key={sub.id} className="flex items-center gap-2">
                            <span>{sub.title}</span>
                            <Badge variant="neutral">{sub.reviewStatus}</Badge>
                            {sub.fileId ? (
                              <a
                                href={`/api/files/${sub.fileId}`}
                                className="text-brand-accent inline-flex items-center gap-1 underline"
                              >
                                <Lock className="h-3 w-3" />
                                {isAr ? "ملف" : "File"}
                              </a>
                            ) : null}
                          </div>
                        ))}
                      </div>
                    ) : null}
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}

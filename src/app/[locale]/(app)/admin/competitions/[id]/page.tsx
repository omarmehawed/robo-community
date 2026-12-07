import { ArrowLeft, Lock, ShieldAlert } from "lucide-react";
import { type Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { PageHeader } from "@/components/shared";
import { Alert, Badge, Button, Card, CardContent, CardHeader, CardTitle } from "@/components/ui";
import { formatDate, isSupportedLocale } from "@/i18n";
import { getCurrentAuthContext } from "@/modules/auth-server";
import { getAdminCompetitionDetail } from "@/modules/competitions-server";
import { hasPermission, PERMISSIONS } from "@/modules/rbac";
import {
  AddStageDialog,
  AdminRegisterParticipantDialog,
  AdminSubmissionDialog,
  ApproveResultForm,
  CompetitionLifecycleForm,
  CreateTeamDialog,
  QueueCompetitionPointsDialog,
  RecordResultDialog,
  ReviewParticipationButtons,
  ReviewSubmissionButtons,
  UpdateStageStatusForm,
} from "../_components/competitions-forms";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ locale: string; id: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) return {};
  return {
    title: locale === "ar" ? "تفاصيل المسابقة — إدارة روبو" : "Competition Detail — ROBO Admin",
    robots: { index: false, follow: false },
  };
}

export default async function AdminCompetitionDetailPage({ params }: PageProps) {
  const { locale, id } = await params;
  if (!isSupportedLocale(locale)) notFound();
  const isAr = locale === "ar";

  const authCtx = await getCurrentAuthContext();
  if (!authCtx) redirect(`/${locale}/login?next=/${locale}/admin/competitions/${id}`);

  if (!hasPermission(authCtx, PERMISSIONS.COMPETITIONS_VIEW)) {
    return (
      <div className="mx-auto max-w-4xl">
        <Alert variant="danger">
          <ShieldAlert className="me-2 inline h-4 w-4" aria-hidden="true" />
          {isAr ? "غير مصرح لك بعرض هذه المسابقة." : "Not authorized to view this competition."}
        </Alert>
      </div>
    );
  }

  const detail = await getAdminCompetitionDetail(authCtx, id).catch(() => null);
  if (!detail) notFound();

  const { competition, members, memberMap, teamMap, storageStatus } = detail;
  const canUpdate = hasPermission(authCtx, PERMISSIONS.COMPETITIONS_MANAGE);
  const canPublish = hasPermission(authCtx, PERMISSIONS.COMPETITIONS_PUBLISH);
  const canManageParticipation = hasPermission(
    authCtx,
    PERMISSIONS.COMPETITIONS_PARTICIPATION_MANAGE,
  );
  const canManageTeams = hasPermission(authCtx, PERMISSIONS.COMPETITIONS_TEAMS_MANAGE);
  const canManageStages = hasPermission(authCtx, PERMISSIONS.COMPETITIONS_STAGES_MANAGE);
  const canReviewSubmissions = hasPermission(authCtx, PERMISSIONS.COMPETITIONS_SUBMISSIONS_REVIEW);
  const canManageResults = hasPermission(authCtx, PERMISSIONS.COMPETITIONS_RESULTS_MANAGE);
  const canApproveResults = hasPermission(authCtx, PERMISSIONS.COMPETITIONS_RESULTS_APPROVE);

  const participationOptions = competition.participations.map((p) => {
    const m = p.memberId ? memberMap.get(p.memberId) : null;
    const t = p.teamId ? teamMap.get(p.teamId) : null;
    const label = t
      ? `[Team] ${t.name}`
      : m
        ? `${m.memberCode} — ${isAr ? m.fullNameAr : m.fullNameEn}`
        : p.id;
    return { id: p.id, label };
  });

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6">
      <div>
        <Button asChild variant="ghost" size="sm">
          <Link href={`/${locale}/admin/competitions`}>
            <ArrowLeft className="me-1 h-4 w-4 rtl:rotate-180" />
            {isAr ? "العودة إلى المسابقات" : "Back to Competitions"}
          </Link>
        </Button>
      </div>

      <PageHeader
        title={isAr ? competition.titleAr : competition.titleEn}
        description={`${competition.category} · ${competition.hostType} · ${formatDate(competition.startsAt, locale)}`}
        actions={
          <div className="flex items-center gap-2">
            <Badge variant="accent">{competition.status}</Badge>
            {competition.isPublic ? (
              <Badge variant="success">{isAr ? "عام" : "Public"}</Badge>
            ) : (
              <Badge variant="neutral">{isAr ? "داخلي" : "Internal"}</Badge>
            )}
          </div>
        }
      />

      {canUpdate ? (
        <Card>
          <CardHeader>
            <CardTitle>
              {isAr ? "دورة حياة المسابقة والنشر" : "Lifecycle & Public Visibility"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <CompetitionLifecycleForm
              locale={locale}
              competitionId={competition.id}
              currentStatus={competition.status}
              isPublic={competition.isPublic}
              canPublish={canPublish}
            />
          </CardContent>
        </Card>
      ) : null}

      {/* Stages */}
      <Card>
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
          <CardTitle>
            {isAr ? "مراحل المسابقة (اختياري)" : "Competition Stages (Optional)"}
          </CardTitle>
          {canManageStages ? (
            <AddStageDialog locale={locale} competitionId={competition.id} />
          ) : null}
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          {competition.stages.length === 0 ? (
            <p className="text-muted-foreground text-sm">
              {isAr ? "لا توجد مراحل مضافة بعد." : "No competition stages added yet."}
            </p>
          ) : (
            competition.stages.map((s) => (
              <div
                key={s.id}
                className="border-border flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3 text-sm"
              >
                <div>
                  <div className="text-brand-primary font-semibold">
                    #{s.sortOrder} · {isAr ? s.titleAr : s.titleEn}
                  </div>
                  <div className="text-muted-foreground text-xs">
                    {s.isPublic ? (isAr ? "عام" : "Public") : isAr ? "داخلي" : "Internal"}
                  </div>
                </div>
                {canManageStages ? (
                  <UpdateStageStatusForm
                    locale={locale}
                    competitionId={competition.id}
                    stageId={s.id}
                    currentStatus={s.status}
                  />
                ) : (
                  <Badge variant="neutral">{s.status}</Badge>
                )}
              </div>
            ))
          )}
        </CardContent>
      </Card>

      {/* Participation & Teams */}
      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
            <CardTitle>{isAr ? "المشاركات" : "Participations"}</CardTitle>
            {canManageParticipation && competition.participationMode !== "TEAM" ? (
              <AdminRegisterParticipantDialog
                locale={locale}
                competitionId={competition.id}
                members={members}
              />
            ) : null}
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            {competition.participations.length === 0 ? (
              <p className="text-muted-foreground text-sm">
                {isAr ? "لا توجد مشاركات مسجلة بعد." : "No participations registered yet."}
              </p>
            ) : (
              competition.participations.map((p) => {
                const m = p.memberId ? memberMap.get(p.memberId) : null;
                const t = p.teamId ? teamMap.get(p.teamId) : null;
                return (
                  <div
                    key={p.id}
                    className="border-border flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3 text-sm"
                  >
                    <div>
                      <div className="text-brand-primary font-semibold">
                        {t ? t.name : m ? (isAr ? m.fullNameAr : m.fullNameEn) : p.id}
                      </div>
                      <div className="text-muted-foreground text-xs">
                        {p.participationStatus} · {p.approvalStatus}
                      </div>
                    </div>
                    {canManageParticipation && p.approvalStatus === "PENDING" ? (
                      <ReviewParticipationButtons
                        locale={locale}
                        competitionId={competition.id}
                        participationId={p.id}
                      />
                    ) : (
                      <Badge variant={p.approvalStatus === "APPROVED" ? "success" : "neutral"}>
                        {p.participationStatus}
                      </Badge>
                    )}
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
            <CardTitle>{isAr ? "فرق المسابقة" : "Competition Teams"}</CardTitle>
            {canManageTeams && competition.participationMode !== "INDIVIDUAL" ? (
              <CreateTeamDialog locale={locale} competitionId={competition.id} members={members} />
            ) : null}
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            {competition.teams.length === 0 ? (
              <p className="text-muted-foreground text-sm">
                {isAr ? "لا توجد فرق مسجلة بعد." : "No competition teams created yet."}
              </p>
            ) : (
              competition.teams.map((t) => (
                <div key={t.id} className="border-border rounded-lg border p-3 text-sm">
                  <div className="text-brand-primary font-semibold">{t.name}</div>
                  <div className="text-muted-foreground text-xs">
                    {t.members.length} {isAr ? "أعضاء" : "members"}
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      {/* Private Submissions */}
      <Card>
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
          <CardTitle>
            {isAr ? "التسليمات والمرفقات الخاصة" : "Private Submissions & Evidence"}
          </CardTitle>
          {canManageParticipation && participationOptions.length > 0 ? (
            <AdminSubmissionDialog
              locale={locale}
              competitionId={competition.id}
              participations={participationOptions}
              stages={competition.stages}
              r2Configured={storageStatus.configured}
            />
          ) : null}
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          {competition.submissions.length === 0 ? (
            <p className="text-muted-foreground text-sm">
              {isAr ? "لا توجد تسليمات مسجلة بعد." : "No submissions recorded yet."}
            </p>
          ) : (
            competition.submissions.map((sub) => (
              <div
                key={sub.id}
                className="border-border flex flex-col gap-2 rounded-lg border p-3 text-sm"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-brand-primary font-semibold">
                    {sub.title} ({sub.submissionType})
                  </div>
                  <Badge variant={sub.reviewStatus === "APPROVED" ? "success" : "accent"}>
                    {sub.reviewStatus}
                  </Badge>
                </div>
                <p className="text-muted-foreground text-xs">{sub.description}</p>
                <div className="flex flex-wrap items-center gap-3 text-xs">
                  {sub.externalUrl ? (
                    <a
                      href={sub.externalUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-brand-accent underline"
                    >
                      {sub.externalUrl}
                    </a>
                  ) : null}
                  {sub.fileId ? (
                    <a
                      href={`/api/files/${sub.fileId}`}
                      className="text-brand-primary inline-flex items-center gap-1 font-semibold underline"
                    >
                      <Lock className="h-3.5 w-3.5" />
                      {isAr ? "تحميل الملف الخاص" : "Download Private File"}
                    </a>
                  ) : null}
                </div>
                {canReviewSubmissions && sub.reviewStatus === "PENDING" ? (
                  <ReviewSubmissionButtons
                    locale={locale}
                    competitionId={competition.id}
                    submissionId={sub.id}
                  />
                ) : null}
              </div>
            ))
          )}
        </CardContent>
      </Card>

      {/* Results & Awards + Phase 8 Achievements & Pending Points */}
      <Card>
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
          <CardTitle>
            {isAr
              ? "النتائج والجوائز وربط نقاط المرحلة 8"
              : "Results, Awards & Phase 8 Points / Achievements"}
          </CardTitle>
          {canManageResults ? (
            <div className="flex flex-wrap items-center gap-2">
              <RecordResultDialog
                locale={locale}
                competitionId={competition.id}
                participations={participationOptions}
              />
              <QueueCompetitionPointsDialog
                locale={locale}
                competitionId={competition.id}
                members={members}
              />
            </div>
          ) : null}
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          {competition.results.length === 0 ? (
            <p className="text-muted-foreground text-sm">
              {isAr ? "لا توجد نتائج مسجلة بعد." : "No results recorded yet."}
            </p>
          ) : (
            competition.results.map((r) => (
              <div
                key={r.id}
                className="border-border flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3 text-sm"
              >
                <div>
                  <div className="text-brand-primary font-semibold">
                    {isAr ? r.resultTitleAr : r.resultTitleEn} ({r.outcomeType})
                  </div>
                  <div className="text-muted-foreground text-xs">
                    {r.approvalStatus} · {r.isPublic ? "Public" : "Private"}
                    {r.achievementId ? " · Linked to Phase 8 Achievement" : ""}
                  </div>
                </div>
                {canApproveResults && r.approvalStatus === "PENDING" ? (
                  <ApproveResultForm
                    locale={locale}
                    competitionId={competition.id}
                    resultId={r.id}
                    isPublic={r.isPublic}
                  />
                ) : (
                  <Badge variant={r.approvalStatus === "APPROVED" ? "success" : "neutral"}>
                    {r.approvalStatus}
                  </Badge>
                )}
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}

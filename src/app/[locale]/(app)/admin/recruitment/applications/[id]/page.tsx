import { ArrowLeft, ShieldAlert } from "lucide-react";
import { type Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { PageHeader } from "@/components/shared";
import { Alert, Badge, Button, Card, CardContent, CardHeader, CardTitle } from "@/components/ui";
import { formatDate, isSupportedLocale } from "@/i18n";
import { getCurrentAuthContext } from "@/modules/auth-server";
import { hasPermission, PERMISSIONS } from "@/modules/rbac";
import { getApplicationDetail } from "@/modules/recruitment-server";
import {
  ApplicationStatusForm,
  OnboardApplicantDialog,
  RecordEvaluationDialog,
  ScheduleInterviewDialog,
} from "./_components/application-detail-forms";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ locale: string; id: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) return {};
  return {
    title: locale === "ar" ? "تفاصيل الطلب — إدارة روبو" : "Application Detail — ROBO Admin",
    robots: { index: false, follow: false },
  };
}

export default async function ApplicationDetailPage({ params }: PageProps) {
  const { locale, id } = await params;
  if (!isSupportedLocale(locale)) notFound();
  const isAr = locale === "ar";

  const authCtx = await getCurrentAuthContext();
  if (!authCtx) redirect(`/${locale}/login?next=/${locale}/admin/recruitment/applications/${id}`);

  if (!hasPermission(authCtx, PERMISSIONS.RECRUITMENT_APPLICATIONS_VIEW)) {
    return (
      <div className="mx-auto max-w-4xl">
        <Alert variant="danger">
          <ShieldAlert className="me-2 inline h-4 w-4" aria-hidden="true" />
          {isAr ? "غير مصرح لك بعرض هذا الطلب." : "Not authorized to view this application."}
        </Alert>
      </div>
    );
  }

  const detail = await getApplicationDetail(authCtx, id).catch(() => null);
  if (!detail) notFound();
  const { app, preferredCommittee } = detail;

  const canReview =
    hasPermission(authCtx, PERMISSIONS.RECRUITMENT_APPLICATIONS_EVALUATE, {
      committeeId: app.preferredCommitteeId,
    }) ||
    hasPermission(authCtx, PERMISSIONS.RECRUITMENT_INTERVIEWS_MANAGE, {
      committeeId: app.preferredCommitteeId,
    }) ||
    hasPermission(authCtx, PERMISSIONS.RECRUITMENT_APPLICATIONS_DECIDE, {
      committeeId: app.preferredCommitteeId,
    });
  const canOnboard = hasPermission(authCtx, PERMISSIONS.RECRUITMENT_APPLICATIONS_ONBOARD, {
    committeeId: app.preferredCommitteeId,
  });

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      <div>
        <Button asChild variant="ghost" size="sm">
          <Link href={`/${locale}/admin/recruitment`}>
            <ArrowLeft className="me-1 h-4 w-4 rtl:rotate-180" />
            {isAr ? "العودة إلى التقديم" : "Back to Recruitment"}
          </Link>
        </Button>
      </div>

      <PageHeader
        title={app.applicantFullName}
        description={`${app.applicantEmail} · ${isAr ? app.cycle.titleAr : app.cycle.titleEn}`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="accent">{app.status}</Badge>
            {canOnboard && app.status === "ACCEPTED" && !app.onboardedMemberId ? (
              <OnboardApplicantDialog locale={locale} applicationId={app.id} />
            ) : null}
          </div>
        }
      />

      <Card>
        <CardHeader>
          <CardTitle>{isAr ? "بيانات المتقدم" : "Applicant Information"}</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 text-sm md:grid-cols-2">
          <div>
            <span className="text-muted-foreground block text-xs">{isAr ? "الهاتف" : "Phone"}</span>
            <span className="font-medium">{app.applicantPhone ?? "—"}</span>
          </div>
          <div>
            <span className="text-muted-foreground block text-xs">
              {isAr ? "الجامعة / السنة" : "University / Year"}
            </span>
            <span className="font-medium">
              {[app.universityName, app.academicYear].filter(Boolean).join(" · ") || "—"}
            </span>
          </div>
          <div>
            <span className="text-muted-foreground block text-xs">
              {isAr ? "اللجنة المفضلة" : "Preferred Committee"}
            </span>
            <span className="font-medium">
              {preferredCommittee
                ? isAr
                  ? preferredCommittee.nameAr
                  : preferredCommittee.nameEn
                : "—"}
            </span>
          </div>
          <div>
            <span className="text-muted-foreground block text-xs">
              {isAr ? "تاريخ التقديم" : "Submitted At"}
            </span>
            <span className="font-medium">{formatDate(app.createdAt, locale)}</span>
          </div>
          <div className="md:col-span-2">
            <span className="text-muted-foreground block text-xs">
              {isAr ? "الدافع للانضمام" : "Motivation"}
            </span>
            <p className="mt-1 whitespace-pre-wrap">{app.motivation ?? "—"}</p>
          </div>
          <div className="md:col-span-2">
            <span className="text-muted-foreground block text-xs">
              {isAr ? "المهارات والخبرة" : "Skills & Experience"}
            </span>
            <p className="mt-1 whitespace-pre-wrap">
              {[app.skills, app.experience].filter(Boolean).join("\n\n") || "—"}
            </p>
          </div>
        </CardContent>
      </Card>

      {canReview ? (
        <Card>
          <CardHeader>
            <CardTitle>{isAr ? "تحديث الحالة" : "Decision & Status Transition"}</CardTitle>
          </CardHeader>
          <CardContent>
            <ApplicationStatusForm
              locale={locale}
              applicationId={app.id}
              currentStatus={app.status}
            />
          </CardContent>
        </Card>
      ) : null}

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2">
            <CardTitle>{isAr ? "التقييمات" : "Evaluations"}</CardTitle>
            {canReview ? <RecordEvaluationDialog locale={locale} applicationId={app.id} /> : null}
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            {app.evaluations.length === 0 ? (
              <p className="text-muted-foreground text-sm">
                {isAr ? "لا توجد تقييمات مسجلة بعد." : "No evaluations recorded yet."}
              </p>
            ) : (
              app.evaluations.map((ev) => (
                <div key={ev.id} className="border-border rounded-lg border p-3 text-sm">
                  <div className="text-brand-primary font-semibold">{ev.overallAssessment}</div>
                  {ev.privateNotes ? (
                    <p className="text-muted-foreground mt-1 text-xs">{ev.privateNotes}</p>
                  ) : null}
                  <div className="text-muted-foreground mt-2 text-xs">
                    {formatDate(ev.createdAt, locale)}
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2">
            <CardTitle>{isAr ? "المقابلات" : "Interviews"}</CardTitle>
            {canReview ? <ScheduleInterviewDialog locale={locale} applicationId={app.id} /> : null}
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            {app.interviews.length === 0 ? (
              <p className="text-muted-foreground text-sm">
                {isAr ? "لا توجد مقابلات مجدولة بعد." : "No interviews scheduled yet."}
              </p>
            ) : (
              app.interviews.map((iv) => (
                <div key={iv.id} className="border-border rounded-lg border p-3 text-sm">
                  <div className="text-brand-primary font-semibold">
                    {formatDate(iv.scheduledAt, locale)} · {iv.status}
                  </div>
                  <div className="text-muted-foreground text-xs">{iv.locationOrMeeting}</div>
                  {iv.privateNotes ? (
                    <p className="text-muted-foreground mt-1 text-xs">{iv.privateNotes}</p>
                  ) : null}
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

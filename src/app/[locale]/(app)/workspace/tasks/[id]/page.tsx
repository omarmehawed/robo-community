import { ArrowLeft } from "lucide-react";
import { type Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { PageHeader } from "@/components/shared";
import { Badge, Button, Card, CardContent, CardHeader, CardTitle } from "@/components/ui";
import { formatDate, isSupportedLocale } from "@/i18n";
import { getCurrentAuthContext } from "@/modules/auth-server";
import { getMemberTaskAssignmentDetail } from "@/modules/tasks-server";
import { StartTaskButton, SubmitWorkForm } from "./_components/member-task-forms";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ locale: string; id: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) return {};
  return {
    title: locale === "ar" ? "تفاصيل المهمة — روبو" : "Task Detail — ROBO",
    robots: { index: false, follow: false },
  };
}

export default async function MemberTaskDetailPage({ params }: PageProps) {
  const { locale, id } = await params;
  if (!isSupportedLocale(locale)) notFound();
  const isAr = locale === "ar";

  const authCtx = await getCurrentAuthContext();
  if (!authCtx) redirect(`/${locale}/login?next=/${locale}/workspace/tasks/${id}`);

  const assignment = await getMemberTaskAssignmentDetail(authCtx, id).catch(() => null);
  if (!assignment) notFound();

  const canStart = assignment.status === "OPEN" || assignment.status === "REJECTED";
  const canSubmit =
    assignment.status === "OPEN" ||
    assignment.status === "IN_PROGRESS" ||
    assignment.status === "REJECTED";

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-6 p-6">
      <div>
        <Button asChild variant="ghost" size="sm">
          <Link href={`/${locale}/workspace/tasks`}>
            <ArrowLeft className="me-1 h-4 w-4 rtl:rotate-180" />
            {isAr ? "العودة إلى مهامي" : "Back to My Tasks"}
          </Link>
        </Button>
      </div>

      <PageHeader
        title={assignment.task.title}
        description={`${assignment.task.category} · ${assignment.task.priority}`}
        actions={<Badge variant="accent">{assignment.status}</Badge>}
      />

      <Card>
        <CardHeader>
          <CardTitle>{isAr ? "تفاصيل المهمة" : "Task Details"}</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-3 text-sm">
          <p className="whitespace-pre-wrap">{assignment.task.description}</p>
          {assignment.task.instructions ? (
            <div className="bg-surface-secondary rounded-lg p-3 text-xs">
              <strong className="mb-1 block">{isAr ? "التعليمات:" : "Instructions:"}</strong>
              {assignment.task.instructions}
            </div>
          ) : null}
          {canStart ? <StartTaskButton locale={locale} assignmentId={assignment.id} /> : null}
        </CardContent>
      </Card>

      {canSubmit ? (
        <Card>
          <CardHeader>
            <CardTitle>{isAr ? "إرسال التسليم" : "Submit Your Work"}</CardTitle>
          </CardHeader>
          <CardContent>
            <SubmitWorkForm locale={locale} assignmentId={assignment.id} />
          </CardContent>
        </Card>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle>{isAr ? "سجل التسليمات والملاحظات" : "Submissions & Feedback"}</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          {assignment.submissions.length === 0 ? (
            <p className="text-muted-foreground text-sm">
              {isAr ? "لم يتم إرسال أي تسليم بعد." : "No submissions yet."}
            </p>
          ) : (
            assignment.submissions.map((sub) => (
              <div key={sub.id} className="border-border rounded-lg border p-3 text-sm">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-muted-foreground text-xs">
                    {formatDate(sub.createdAt, locale)}
                  </span>
                  <Badge
                    variant={
                      sub.reviewStatus === "APPROVED"
                        ? "success"
                        : sub.reviewStatus === "REJECTED"
                          ? "danger"
                          : "accent"
                    }
                  >
                    {sub.reviewStatus}
                  </Badge>
                </div>
                <p className="mt-2 whitespace-pre-wrap">{sub.description}</p>
                {sub.feedback ? (
                  <p className="bg-surface-secondary text-brand-primary mt-2 rounded p-2 text-xs">
                    <strong>{isAr ? "ملاحظات المراجع:" : "Reviewer Feedback:"}</strong>{" "}
                    {sub.feedback}
                  </p>
                ) : null}
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}

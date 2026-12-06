import { CheckSquare, ShieldAlert } from "lucide-react";
import { type Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Grid } from "@/components/layouts";
import { EmptyState, PageHeader } from "@/components/shared";
import { Alert, Badge, Card, CardContent, CardHeader, CardTitle } from "@/components/ui";
import { formatDate, isSupportedLocale } from "@/i18n";
import { getCurrentAuthContext } from "@/modules/auth-server";
import { hasPermission, PERMISSIONS } from "@/modules/rbac";
import { getAdminTasksDashboardData } from "@/modules/tasks-server";
import { CreateTaskForm, ReviewSubmissionForm } from "./_components/tasks-forms";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) return {};
  return {
    title: locale === "ar" ? "إدارة المهام — إدارة روبو" : "Tasks Management — ROBO Admin",
    robots: { index: false, follow: false },
  };
}

export default async function AdminTasksPage({ params }: PageProps) {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) notFound();
  const isAr = locale === "ar";

  const authCtx = await getCurrentAuthContext();
  if (!authCtx) redirect(`/${locale}/login?next=/${locale}/admin/tasks`);

  if (!hasPermission(authCtx, PERMISSIONS.TASKS_VIEW_ALL)) {
    return (
      <div className="mx-auto max-w-4xl">
        <Alert variant="danger">
          <ShieldAlert className="me-2 inline h-4 w-4" aria-hidden="true" />
          {isAr
            ? "لا تملك صلاحية عرض وحدة المهام."
            : "You do not have permission to view Tasks Management."}
        </Alert>
      </div>
    );
  }

  const data = await getAdminTasksDashboardData(authCtx);
  const canManage = hasPermission(authCtx, PERMISSIONS.TASKS_MANAGE);
  const canReview = hasPermission(authCtx, PERMISSIONS.TASKS_REVIEW);

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-6">
      <PageHeader
        title={isAr ? "إدارة المهام" : "Tasks Management"}
        description={
          isAr
            ? "إنشاء المهام وتعيينها للأعضاء أو اللجان، ومراجعة تسليمات الأعضاء وربطها بنقاط معلّقة."
            : "Create and assign tasks to individuals, groups, or committees, and review submissions with pending Points integration."
        }
      />

      <Grid cols={4} gap="medium">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-muted-foreground text-xs uppercase">
              {isAr ? "إجمالي المهام" : "Total Tasks"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="type-heading-lg text-brand-primary">{data.stats.totalTasks}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-muted-foreground text-xs uppercase">
              {isAr ? "تعيينات نشطة" : "Open / In Progress"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="type-heading-lg text-brand-secondary">{data.stats.openAssignments}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-muted-foreground text-xs uppercase">
              {isAr ? "تسليمات للمراجعة" : "Pending Submissions"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="type-heading-lg text-brand-accent">{data.stats.pendingSubmissions}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-muted-foreground text-xs uppercase">
              {isAr ? "تعيينات مكتملة" : "Completed"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="type-heading-lg text-success">{data.stats.completedAssignments}</p>
          </CardContent>
        </Card>
      </Grid>

      {canManage ? (
        <Card>
          <CardHeader>
            <CardTitle>{isAr ? "إنشاء وتعيين مهمة جديدة" : "Create & Assign New Task"}</CardTitle>
          </CardHeader>
          <CardContent>
            <CreateTaskForm locale={locale} members={data.members} committees={data.committees} />
          </CardContent>
        </Card>
      ) : null}

      {/* Pending Submissions Review Queue */}
      <Card>
        <CardHeader>
          <CardTitle>
            {isAr ? "قائمة مراجعة التسليمات" : "Pending Submissions Review Queue"}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {data.pendingSubmissions.length === 0 ? (
            <p className="text-muted-foreground text-sm">
              {isAr ? "لا توجد تسليمات بانتظار المراجعة." : "No submissions waiting for review."}
            </p>
          ) : (
            <div className="flex flex-col gap-3">
              {data.pendingSubmissions.map((sub) => (
                <div
                  key={sub.id}
                  className="border-border flex flex-col gap-3 rounded-lg border p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="text-brand-primary font-semibold">
                        {sub.assignment.task.title}
                      </div>
                      <div className="text-muted-foreground text-xs">
                        {sub.member
                          ? isAr
                            ? sub.member.fullNameAr
                            : sub.member.fullNameEn
                          : sub.memberId}{" "}
                        · {formatDate(sub.createdAt, locale)}
                      </div>
                    </div>
                    {sub.assignment.task.proposedPoints ? (
                      <Badge variant="accent">
                        +{sub.assignment.task.proposedPoints} {isAr ? "نقطة" : "pts"}
                      </Badge>
                    ) : null}
                  </div>
                  <p className="text-sm whitespace-pre-wrap">{sub.description}</p>
                  {sub.evidenceUrl ? (
                    <a
                      href={sub.evidenceUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-brand-accent text-xs underline"
                    >
                      {sub.evidenceUrl}
                    </a>
                  ) : null}
                  {canReview ? (
                    <ReviewSubmissionForm locale={locale} submissionId={sub.id} />
                  ) : null}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Tasks List */}
      <Card>
        <CardHeader>
          <CardTitle>{isAr ? "قائمة المهام" : "Tasks List"}</CardTitle>
        </CardHeader>
        <CardContent>
          {data.tasks.length === 0 ? (
            <EmptyState
              icon={<CheckSquare className="h-6 w-6" />}
              title={isAr ? "لا توجد مهام بعد" : "No tasks yet"}
              description={
                isAr
                  ? "أنشئ أول مهمة وعيّنها لأعضاء لجنتك."
                  : "Create your first task and assign it to members or a committee."
              }
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-start text-sm">
                <thead>
                  <tr className="border-border text-muted-foreground border-b text-xs uppercase">
                    <th className="py-2 pe-4 text-start">{isAr ? "المهمة" : "Task"}</th>
                    <th className="py-2 pe-4 text-start">{isAr ? "الأولوية" : "Priority"}</th>
                    <th className="py-2 pe-4 text-start">{isAr ? "المعينون" : "Assignees"}</th>
                    <th className="py-2 pe-4 text-start">{isAr ? "المكتمل" : "Completed"}</th>
                    <th className="py-2 text-start">{isAr ? "النقاط" : "Points"}</th>
                  </tr>
                </thead>
                <tbody>
                  {data.tasks.map((t) => {
                    const completedCount = t.assignments.filter(
                      (a) => a.status === "COMPLETED",
                    ).length;
                    return (
                      <tr key={t.id} className="border-border border-b last:border-0">
                        <td className="py-3 pe-4">
                          <div className="text-brand-primary font-semibold">{t.title}</div>
                          <div className="text-muted-foreground text-xs">{t.category}</div>
                        </td>
                        <td className="py-3 pe-4">
                          <Badge variant="neutral">{t.priority}</Badge>
                        </td>
                        <td className="py-3 pe-4">{t.assignments.length}</td>
                        <td className="py-3 pe-4">{completedCount}</td>
                        <td className="py-3">{t.proposedPoints ?? "—"}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

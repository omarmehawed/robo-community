import { CheckSquare, ShieldAlert } from "lucide-react";
import { type Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { EmptyState, PageHeader } from "@/components/shared";
import { Alert, Badge, Button, Card, CardContent, CardHeader, CardTitle } from "@/components/ui";
import { formatDate, isSupportedLocale } from "@/i18n";
import { getCurrentAuthContext } from "@/modules/auth-server";
import { hasPermission, PERMISSIONS } from "@/modules/rbac";
import { getMemberOwnTasksData } from "@/modules/tasks-server";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) return {};
  return {
    title: locale === "ar" ? "مهامي — روبو" : "My Tasks — ROBO",
    robots: { index: false, follow: false },
  };
}

export default async function MemberWorkspaceTasksPage({ params }: PageProps) {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) notFound();
  const isAr = locale === "ar";

  const authCtx = await getCurrentAuthContext();
  if (!authCtx) redirect(`/${locale}/login?next=/${locale}/workspace/tasks`);

  if (!hasPermission(authCtx, PERMISSIONS.TASKS_VIEW, { ownerUserId: authCtx.userId })) {
    return (
      <div className="mx-auto max-w-4xl p-6">
        <Alert variant="danger">
          <ShieldAlert className="me-2 inline h-4 w-4" aria-hidden="true" />
          {isAr ? "غير مصرح لك بعرض صفحة المهام." : "You do not have permission to view tasks."}
        </Alert>
      </div>
    );
  }

  const data = await getMemberOwnTasksData(authCtx);

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6 p-6">
      <PageHeader
        title={isAr ? "مهامي المعيّنة" : "My Assigned Tasks"}
        description={
          isAr
            ? "تابع تقدم مهامك، وأرسل التسليمات، واطلع على ملاحظات المراجعة."
            : "Track your assigned tasks, submit your work, and view reviewer feedback."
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
            : "Your user account is not linked to a member record yet."}
        </Alert>
      ) : data.assignments.length === 0 ? (
        <EmptyState
          icon={<CheckSquare className="h-6 w-6" />}
          title={isAr ? "لا توجد مهام معيّنة لك حالياً" : "No tasks assigned yet"}
          description={
            isAr
              ? "ستظهر هنا المهام التي يتم تعيينها لك أو للجنتك."
              : "Tasks assigned to you or your committee will appear here."
          }
        />
      ) : (
        <div className="flex flex-col gap-4">
          {data.assignments.map((a) => (
            <Card key={a.id}>
              <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
                <div>
                  <CardTitle>{a.task.title}</CardTitle>
                  <p className="text-muted-foreground mt-1 text-xs">
                    {a.task.category} · {a.task.priority}
                    {a.task.dueAt
                      ? ` · ${isAr ? "الاستحقاق:" : "Due:"} ${formatDate(a.task.dueAt, locale)}`
                      : ""}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge
                    variant={
                      a.status === "COMPLETED"
                        ? "success"
                        : a.status === "REJECTED"
                          ? "danger"
                          : "accent"
                    }
                  >
                    {a.status}
                  </Badge>
                  <Button asChild size="sm" variant="primary">
                    <Link href={`/${locale}/workspace/tasks/${a.id}`}>
                      {isAr ? "فتح المهمة" : "Open Task"}
                    </Link>
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground text-sm">{a.task.description}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

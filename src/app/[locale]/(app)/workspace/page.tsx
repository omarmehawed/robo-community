import { Award, Bell, CheckSquare, ShieldCheck, Trophy } from "lucide-react";
import { type Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Alert, Badge, Button, Card, CardContent, CardHeader, CardTitle } from "@/components/ui";
import { getAuthCopy } from "@/content/auth/copy";
import { isSupportedLocale } from "@/i18n";
import { getCurrentAuthContext } from "@/modules/auth-server";
import { hasPermission, PERMISSIONS } from "@/modules/rbac";

export const dynamic = "force-dynamic";

interface WorkspacePageProps {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: WorkspacePageProps): Promise<Metadata> {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) return {};
  const copy = getAuthCopy(locale);
  return {
    title: copy.workspace.title,
    robots: { index: false, follow: false },
  };
}

export default async function MemberWorkspacePage({ params }: WorkspacePageProps) {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) {
    notFound();
  }

  const authCtx = await getCurrentAuthContext();
  if (!authCtx) {
    redirect(`/${locale}/login?next=/${locale}/workspace`);
  }

  const copy = getAuthCopy(locale);
  const canAccessAdmin = hasPermission(authCtx, PERMISSIONS.ADMIN_DASHBOARD_VIEW);
  const canViewOwnTasks = hasPermission(authCtx, PERMISSIONS.TASKS_VIEW, {
    ownerUserId: authCtx.userId,
  });
  const canViewOwnPoints = hasPermission(authCtx, PERMISSIONS.POINTS_VIEW, {
    ownerUserId: authCtx.userId,
  });
  const canViewOwnCompetitions = hasPermission(authCtx, PERMISSIONS.COMPETITIONS_VIEW, {
    ownerUserId: authCtx.userId,
  });
  const isAr = locale === "ar";

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-col gap-1 text-start">
          <h1 className="type-h2 text-brand-primary">
            {isAr ? `مرحباً، ${authCtx.displayName}` : `Welcome, ${authCtx.displayName}`}
          </h1>
          <p className="type-body-sm text-muted-foreground">{copy.workspace.description}</p>
        </div>
        {canAccessAdmin ? (
          <Button asChild variant="primary" size="sm">
            <Link href={`/${locale}/admin`}>{copy.workspace.adminCta}</Link>
          </Button>
        ) : null}
      </div>

      <Alert variant="info">{copy.workspace.phaseNotice}</Alert>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <ShieldCheck className="text-brand-accent h-4 w-4" aria-hidden="true" />
            {copy.workspace.rolesTitle}
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap gap-2">
            {[authCtx.systemRole, ...(authCtx.functionalRole ? [authCtx.functionalRole] : [])].map(
              (role) => (
                <Badge key={role} variant="accent">
                  {role}
                </Badge>
              ),
            )}
          </div>
          <Button asChild variant="outline" size="sm">
            <Link href={`/${locale}/account/security`}>{copy.workspace.securityCta}</Link>
          </Button>
        </CardContent>
      </Card>

      {/* 2x2 Quick-Action Cards */}
      <div className="grid gap-4 sm:grid-cols-2">
        {canViewOwnTasks ? (
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-base">
                <CheckSquare className="text-brand-accent h-4 w-4" aria-hidden="true" />
                {isAr ? "مهامي" : "My Tasks"}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <Button asChild size="sm" variant="outline" fullWidth>
                <Link href={`/${locale}/workspace/tasks`}>
                  {isAr ? "عرض المهام" : "Open Tasks"}
                </Link>
              </Button>
            </CardContent>
          </Card>
        ) : null}

        {canViewOwnPoints ? (
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-base">
                <Award className="text-brand-accent h-4 w-4" aria-hidden="true" />
                {isAr ? "نقاطي ورتبتي" : "Points & Rank"}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <Button asChild size="sm" variant="outline" fullWidth>
                <Link href={`/${locale}/workspace/points`}>
                  {isAr ? "عرض النقاط" : "Open Points"}
                </Link>
              </Button>
            </CardContent>
          </Card>
        ) : null}

        {canViewOwnCompetitions ? (
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-base">
                <Trophy className="text-brand-accent h-4 w-4" aria-hidden="true" />
                {isAr ? "مسابقاتي" : "Competitions"}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <Button asChild size="sm" variant="outline" fullWidth>
                <Link href={`/${locale}/workspace/competitions`}>
                  {isAr ? "عرض المسابقات" : "Open Competitions"}
                </Link>
              </Button>
            </CardContent>
          </Card>
        ) : null}

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-base">
              <Bell className="text-brand-accent h-4 w-4" aria-hidden="true" />
              {isAr ? "الإشعارات" : "Notifications"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Button asChild size="sm" variant="outline" fullWidth>
              <Link href={`/${locale}/workspace/notifications`}>
                {isAr ? "عرض الإشعارات" : "Open Notifications"}
              </Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

import { Award, Bell, CheckSquare, LogOut, ShieldCheck, Trophy } from "lucide-react";
import { type Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Container } from "@/components/layouts";
import { PublicPageHero } from "@/components/public";
import { Alert, Badge, Button, Card, CardContent, CardHeader, CardTitle } from "@/components/ui";
import { getAuthCopy } from "@/content/auth/copy";
import { isSupportedLocale } from "@/i18n";
import { logoutAction } from "@/modules/auth";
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
    <div className="flex flex-col">
      <PublicPageHero
        overline={copy.workspace.overline}
        title={`${copy.workspace.title} — ${authCtx.displayName}`}
        description={copy.workspace.description}
        actions={
          <>
            <Button
              asChild
              variant="primary"
              leadingIcon={<ShieldCheck className="h-4 w-4" aria-hidden="true" />}
            >
              <Link href={`/${locale}/account/security`}>{copy.workspace.securityCta}</Link>
            </Button>
            {canViewOwnTasks ? (
              <Link
                href={`/${locale}/workspace/tasks`}
                className="border-brand-accent/50 bg-brand-secondary/80 text-text-inverse hover:border-brand-accent hover:bg-brand-secondary inline-flex h-10 items-center justify-center gap-2 rounded-md border px-4 text-sm font-medium transition-colors"
              >
                <CheckSquare className="h-4 w-4" aria-hidden="true" />
                {isAr ? "مهامي" : "My Tasks"}
              </Link>
            ) : null}
            {canViewOwnPoints ? (
              <Link
                href={`/${locale}/workspace/points`}
                className="border-brand-accent/50 bg-brand-secondary/80 text-text-inverse hover:border-brand-accent hover:bg-brand-secondary inline-flex h-10 items-center justify-center gap-2 rounded-md border px-4 text-sm font-medium transition-colors"
              >
                <Award className="h-4 w-4" aria-hidden="true" />
                {isAr ? "نقاطي ورتبتي" : "My Points & Rank"}
              </Link>
            ) : null}
            {canViewOwnCompetitions ? (
              <Link
                href={`/${locale}/workspace/competitions`}
                className="border-brand-accent/50 bg-brand-secondary/80 text-text-inverse hover:border-brand-accent hover:bg-brand-secondary inline-flex h-10 items-center justify-center gap-2 rounded-md border px-4 text-sm font-medium transition-colors"
              >
                <Trophy className="h-4 w-4" aria-hidden="true" />
                {isAr ? "مسابقاتي" : "My Competitions"}
              </Link>
            ) : null}
            <Link
              href={`/${locale}/workspace/notifications`}
              className="border-brand-accent/50 bg-brand-secondary/80 text-text-inverse hover:border-brand-accent hover:bg-brand-secondary inline-flex h-10 items-center justify-center gap-2 rounded-md border px-4 text-sm font-medium transition-colors"
            >
              <Bell className="h-4 w-4" aria-hidden="true" />
              {isAr ? "إشعارات تيليجرام" : "Telegram & Alerts"}
            </Link>
            {canAccessAdmin ? (
              <Link
                href={`/${locale}/admin`}
                className="border-brand-accent/50 bg-brand-secondary/80 text-text-inverse hover:border-brand-accent hover:bg-brand-secondary inline-flex h-10 items-center justify-center rounded-md border px-4 text-sm font-medium transition-colors"
              >
                {copy.workspace.adminCta}
              </Link>
            ) : null}
          </>
        }
      />

      <section className="bg-surface-secondary py-14 sm:py-16">
        <Container size="dashboard" className="flex flex-col gap-6">
          <Alert variant="info">{copy.workspace.phaseNotice}</Alert>

          <Card>
            <CardHeader>
              <CardTitle>{copy.workspace.rolesTitle}</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap gap-2">
                {[
                  authCtx.systemRole,
                  ...(authCtx.functionalRole ? [authCtx.functionalRole] : []),
                ].map((role) => (
                  <Badge key={role} variant="accent">
                    {role}
                  </Badge>
                ))}
              </div>
              <form action={logoutAction}>
                <input type="hidden" name="locale" value={locale} />
                <Button
                  type="submit"
                  variant="outline"
                  size="sm"
                  leadingIcon={<LogOut className="h-4 w-4" aria-hidden="true" />}
                >
                  {copy.common.signOut}
                </Button>
              </form>
            </CardContent>
          </Card>
        </Container>
      </section>
    </div>
  );
}

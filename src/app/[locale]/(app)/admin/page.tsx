import {
  Activity,
  ArrowRight,
  CheckCircle2,
  Database,
  KeyRound,
  MessageSquare,
  Server,
  Settings,
  Shield,
  Users,
} from "lucide-react";
import { type Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Grid } from "@/components/layouts";
import { SectionHeader } from "@/components/shared";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui";
import { getAdminCopy } from "@/content/admin/copy";
import { formatDate, isSupportedLocale } from "@/i18n";
import { PLANNED_ADMIN_MODULES } from "@/modules/admin";
import { getAdminOverviewData } from "@/modules/admin-server";
import { getCurrentAuthContext } from "@/modules/auth-server";
import { hasPermission, PERMISSIONS } from "@/modules/rbac";

export const dynamic = "force-dynamic";

interface AdminOverviewPageProps {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: AdminOverviewPageProps): Promise<Metadata> {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) return {};
  const copy = getAdminCopy(locale);
  return {
    title: `${copy.overview.title} — ${copy.brandTitle}`,
    robots: { index: false, follow: false },
  };
}

export default async function AdminOverviewPage({ params }: AdminOverviewPageProps) {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) {
    notFound();
  }

  const authCtx = await getCurrentAuthContext();
  if (!authCtx) {
    redirect(`/${locale}/login?next=/${locale}/admin`);
  }

  const copy = getAdminCopy(locale);
  const overview = await getAdminOverviewData(authCtx);
  const todayFormatted = formatDate(new Date().toISOString(), locale);

  const canViewRoles = hasPermission(authCtx, PERMISSIONS.SYSTEM_ROLES_MANAGE);
  const canViewAudit = hasPermission(authCtx, PERMISSIONS.SYSTEM_AUDIT_LOGS_VIEW);
  const canViewSettings = hasPermission(authCtx, PERMISSIONS.SYSTEM_SETTINGS_VIEW);

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-8">
      {/* A. Welcome Banner */}
      <div className="border-brand-accent/40 bg-brand-primary bg-robo-grid-dark text-text-inverse relative overflow-hidden rounded-2xl border p-6 sm:p-8">
        <div
          aria-hidden="true"
          className="bg-robo-hero-glow pointer-events-none absolute inset-0"
        />
        <div className="relative flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex flex-col gap-1.5 text-start">
            <span className="text-brand-accent text-xs font-semibold tracking-wide uppercase">
              {todayFormatted}
            </span>
            <h1 className="type-h1 text-text-inverse">
              {copy.overview.welcomePrefix} {authCtx.displayName}
            </h1>
            <p className="type-body-md text-text-inverse/80 max-w-2xl">{copy.overview.subtitle}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {[authCtx.systemRole, ...(authCtx.functionalRole ? [authCtx.functionalRole] : [])].map(
              (role) => (
                <Badge key={role} variant="accent">
                  {role}
                </Badge>
              ),
            )}
          </div>
        </div>
      </div>

      {/* B. System Status */}
      <section className="flex flex-col gap-4">
        <SectionHeader title={copy.overview.systemStatusTitle} />
        <Grid cols={4} gap="medium">
          <Card>
            <CardContent className="flex items-center gap-3 p-5">
              <span className="bg-surface-accent text-brand-primary flex h-10 w-10 shrink-0 items-center justify-center rounded-lg">
                <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
              </span>
              <div className="min-w-0 text-start">
                <p className="type-caption text-muted-foreground">{copy.overview.appStatusLabel}</p>
                <p className="text-brand-primary font-semibold">{copy.overview.appOperational}</p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="flex items-center gap-3 p-5">
              <span className="bg-surface-accent text-brand-primary flex h-10 w-10 shrink-0 items-center justify-center rounded-lg">
                <Database className="h-5 w-5" aria-hidden="true" />
              </span>
              <div className="min-w-0 text-start">
                <p className="type-caption text-muted-foreground">{copy.overview.dbStatusLabel}</p>
                <p className="text-brand-primary font-semibold">
                  {overview.systemStatus.databaseStatus === "connected"
                    ? copy.overview.dbConnected
                    : copy.overview.dbDegraded}
                  {overview.systemStatus.databaseLatencyMs !== null ? (
                    <span className="type-mono text-muted-foreground ms-1.5 text-xs font-normal">
                      ({overview.systemStatus.databaseLatencyMs}ms)
                    </span>
                  ) : null}
                </p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="flex items-center gap-3 p-5">
              <span className="bg-surface-accent text-brand-primary flex h-10 w-10 shrink-0 items-center justify-center rounded-lg">
                <Server className="h-5 w-5" aria-hidden="true" />
              </span>
              <div className="min-w-0 text-start">
                <p className="type-caption text-muted-foreground">{copy.overview.envLabel}</p>
                <p className="type-mono text-brand-primary text-sm font-semibold">
                  {overview.systemStatus.environment}
                </p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="flex items-center gap-3 p-5">
              <span className="bg-surface-accent text-brand-primary flex h-10 w-10 shrink-0 items-center justify-center rounded-lg">
                <KeyRound className="h-5 w-5" aria-hidden="true" />
              </span>
              <div className="min-w-0 text-start">
                <p className="type-caption text-muted-foreground">{copy.overview.authModeLabel}</p>
                <p className="text-brand-primary truncate text-sm font-semibold">
                  {copy.overview.authModeValue}
                </p>
              </div>
            </CardContent>
          </Card>
        </Grid>
      </section>

      {/* C. Real Platform Statistics (Implemented Modules Only) */}
      <section className="flex flex-col gap-4">
        <SectionHeader title={copy.overview.statsTitle} description={copy.overview.statsSubtitle} />
        <Grid cols={3} gap="medium">
          <Card>
            <CardHeader className="pb-2">
              <CardDescription className="flex items-center justify-between">
                <span>{locale === "ar" ? "الأعضاء النشطون" : "Active Members"}</span>
                <Users className="text-accent-text h-4 w-4" aria-hidden="true" />
              </CardDescription>
              <CardTitle className="type-display-sm type-mono text-brand-primary">
                {overview.stats.activeMembers}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="type-caption text-muted-foreground">
                {locale === "ar" ? "غير نشط" : "Inactive"}:{" "}
                <strong className="text-brand-primary">{overview.stats.inactiveMembers}</strong> ·{" "}
                {locale === "ar" ? "خريجون" : "Alumni"}:{" "}
                <strong className="text-brand-primary">{overview.stats.alumniMembers}</strong>
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardDescription className="flex items-center justify-between">
                <span>{locale === "ar" ? "اللجان والقيادة" : "Committees & Leadership"}</span>
                <Shield className="text-accent-text h-4 w-4" aria-hidden="true" />
              </CardDescription>
              <CardTitle className="type-display-sm type-mono text-brand-primary">
                {overview.stats.totalCommittees} / {overview.stats.activeLeadershipCount}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="type-caption text-muted-foreground">
                {copy.overview.rolesPermissions}:{" "}
                <strong className="text-brand-primary">
                  {overview.stats.totalRoles} / {overview.stats.totalPermissions}
                </strong>
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardDescription className="flex items-center justify-between">
                <span>{copy.overview.totalUsers}</span>
                <MessageSquare className="text-accent-text h-4 w-4" aria-hidden="true" />
              </CardDescription>
              <CardTitle className="type-display-sm type-mono text-brand-primary">
                {overview.stats.totalUsers}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="type-caption text-muted-foreground">
                {copy.overview.activeSessions}:{" "}
                <strong className="text-brand-primary">{overview.stats.activeSessions}</strong> ·{" "}
                {copy.overview.contactInquiries}:{" "}
                <strong className="text-brand-primary">{overview.stats.contactSubmissions}</strong>
              </p>
            </CardContent>
          </Card>
        </Grid>
      </section>

      {/* D. Quick Actions & E. Recent Audit Activity */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,0.42fr)_minmax(0,0.58fr)]">
        {/* Quick Actions (Implemented Controls Only) */}
        <Card className="h-fit">
          <CardHeader>
            <CardTitle>{copy.overview.quickActionsTitle}</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-2.5">
            {canViewRoles ? (
              <Button
                asChild
                variant="outline"
                className="justify-between"
                trailingIcon={<ArrowRight className="h-4 w-4 rtl:rotate-180" />}
              >
                <Link href={`/${locale}/admin/roles`}>
                  <span className="inline-flex items-center gap-2">
                    <Shield className="text-accent-text h-4 w-4" aria-hidden="true" />
                    {copy.nav.roles}
                  </span>
                </Link>
              </Button>
            ) : null}

            {canViewAudit ? (
              <Button
                asChild
                variant="outline"
                className="justify-between"
                trailingIcon={<ArrowRight className="h-4 w-4 rtl:rotate-180" />}
              >
                <Link href={`/${locale}/admin/audit-logs`}>
                  <span className="inline-flex items-center gap-2">
                    <Activity className="text-accent-text h-4 w-4" aria-hidden="true" />
                    {copy.nav.auditLogs}
                  </span>
                </Link>
              </Button>
            ) : null}

            {canViewSettings ? (
              <Button
                asChild
                variant="outline"
                className="justify-between"
                trailingIcon={<ArrowRight className="h-4 w-4 rtl:rotate-180" />}
              >
                <Link href={`/${locale}/admin/settings`}>
                  <span className="inline-flex items-center gap-2">
                    <Settings className="text-accent-text h-4 w-4" aria-hidden="true" />
                    {copy.nav.settings}
                  </span>
                </Link>
              </Button>
            ) : null}

            <Button
              asChild
              variant="outline"
              className="justify-between"
              trailingIcon={<ArrowRight className="h-4 w-4 rtl:rotate-180" />}
            >
              <Link href={`/${locale}/account/security`}>
                <span className="inline-flex items-center gap-2">
                  <KeyRound className="text-accent-text h-4 w-4" aria-hidden="true" />
                  {copy.nav.accountSecurity}
                </span>
              </Link>
            </Button>
          </CardContent>
        </Card>

        {/* Recent Real Audit Events */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2">
            <CardTitle>{copy.overview.recentActivityTitle}</CardTitle>
            {canViewAudit ? (
              <Button asChild variant="link" size="sm">
                <Link href={`/${locale}/admin/audit-logs`}>{copy.overview.viewAllAuditLogs}</Link>
              </Button>
            ) : null}
          </CardHeader>
          <CardContent>
            {overview.recentAuditEvents.length === 0 ? (
              <p className="type-body-sm text-muted-foreground">
                {copy.overview.recentActivityEmpty}
              </p>
            ) : (
              <div className="divide-border flex flex-col divide-y">
                {overview.recentAuditEvents.map((ev) => (
                  <div
                    key={ev.id}
                    className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm"
                  >
                    <div className="min-w-0 text-start">
                      <p className="type-mono text-brand-primary truncate text-xs font-semibold">
                        {ev.action}
                      </p>
                      <p className="type-caption text-muted-foreground">
                        {ev.actorUsername ? `@${ev.actorUsername}` : copy.audit.systemActor} ·{" "}
                        {formatDate(ev.createdAt.toISOString(), locale)}
                      </p>
                    </div>
                    <Badge
                      variant={
                        ev.result === "SUCCESS"
                          ? "success"
                          : ev.result === "DENIED"
                            ? "warning"
                            : "danger"
                      }
                    >
                      {ev.result}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* F. Upcoming Development Modules */}
      <section className="flex flex-col gap-4">
        <SectionHeader
          title={copy.overview.roadmapTitle}
          description={copy.overview.roadmapSubtitle}
        />
        <Grid cols={3} gap="medium">
          {PLANNED_ADMIN_MODULES.slice(0, 6).map((mod) => (
            <Link
              key={mod.slug}
              href={`/${locale}/admin/modules/${mod.slug}`}
              className="border-border bg-background hover:border-brand-accent/60 flex flex-col gap-2 rounded-xl border p-4 text-start transition-colors"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-brand-primary text-sm font-semibold">
                  {locale === "ar" ? mod.titleAr : mod.titleEn}
                </span>
                <Badge variant="neutral">
                  {locale === "ar" ? mod.phaseLabelAr : mod.phaseLabelEn}
                </Badge>
              </div>
              <p className="type-caption text-muted-foreground line-clamp-2">
                {locale === "ar" ? mod.descriptionAr : mod.descriptionEn}
              </p>
            </Link>
          ))}
        </Grid>
      </section>
    </div>
  );
}

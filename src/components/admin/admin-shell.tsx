"use client";

import {
  Activity,
  Award,
  BarChart3,
  BookOpen,
  Calendar,
  CheckSquare,
  ExternalLink,
  FileText,
  FolderKanban,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Menu,
  Send,
  Settings,
  Shield,
  Trophy,
  UserPlus,
  Users,
  UsersRound,
  X,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { type ReactNode, useState } from "react";
import { LanguageSwitcher } from "@/components/public";
import { Badge, Button } from "@/components/ui";
import { type AdminCopy } from "@/content/admin/copy";
import { type Locale } from "@/i18n";
import { PLANNED_ADMIN_MODULES } from "@/modules/admin";
import { logoutAction } from "@/modules/auth";
import { PERMISSIONS } from "@/modules/rbac";
import { cn } from "@/lib/utilities";

const PLANNED_ICONS: Record<string, typeof Users> = {
  members: Users,
  leadership: Shield,
  committees: UsersRound,
  recruitment: UserPlus,
  "points-ranks": Award,
  tasks: CheckSquare,
  "events-attendance": Calendar,
  competitions: Trophy,
  announcements: Megaphone,
  telegram: Send,
  "reports-analytics": BarChart3,
  cms: FileText,
  projects: FolderKanban,
  learning: BookOpen,
};

export interface AdminShellProps {
  locale: Locale;
  copy: AdminCopy;
  user: {
    displayName: string;
    username: string;
    systemRole: string;
    roles: readonly string[];
    permissions: readonly string[];
  };
  children: ReactNode;
}

export function AdminShell({ locale, copy, user, children }: AdminShellProps) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isSuperAdmin = user.systemRole === "SUPER_ADMIN";
  const canViewMembers = user.permissions.includes(PERMISSIONS.MEMBERS_DIRECTORY_VIEW);
  const canViewCommittees = user.permissions.includes(PERMISSIONS.COMMITTEES_VIEW);
  const canViewLeadership = user.permissions.includes(PERMISSIONS.LEADERSHIP_VIEW);
  const canViewRecruitment =
    user.permissions.includes(PERMISSIONS.RECRUITMENT_CYCLES_VIEW) ||
    user.permissions.includes(PERMISSIONS.RECRUITMENT_APPLICATIONS_VIEW);
  const canViewPoints = user.permissions.includes(PERMISSIONS.POINTS_VIEW);
  const canViewTasks = user.permissions.includes(PERMISSIONS.TASKS_VIEW);
  const canViewEvents = user.permissions.includes(PERMISSIONS.EVENTS_VIEW);
  const canViewCompetitions = user.permissions.includes(PERMISSIONS.COMPETITIONS_VIEW);
  const canViewTelegram = user.permissions.includes(PERMISSIONS.TELEGRAM_CONFIG_VIEW);
  const canViewAnnouncements = user.permissions.includes(PERMISSIONS.ANNOUNCEMENTS_VIEW);
  const canViewCms = user.permissions.includes(PERMISSIONS.CMS_VIEW);
  const canViewRoles = isSuperAdmin || user.permissions.includes(PERMISSIONS.SYSTEM_ROLES_MANAGE);
  const canViewUsers =
    isSuperAdmin || user.permissions.includes(PERMISSIONS.SYSTEM_EXTERNAL_PERMISSIONS_MANAGE);
  const canViewAudit = user.permissions.includes(PERMISSIONS.SYSTEM_AUDIT_LOGS_VIEW);
  const canViewSettings = user.permissions.includes(PERMISSIONS.SYSTEM_SETTINGS_VIEW);

  const isActive = (href: string) =>
    href === `/${locale}/admin`
      ? pathname === href
      : pathname === href || pathname.startsWith(`${href}/`);

  const plannedItems = PLANNED_ADMIN_MODULES.filter((m) => m.status === "planned");
  const deferredItems = PLANNED_ADMIN_MODULES.filter((m) => m.status === "coming_soon");

  const renderNavContent = (onNavigate?: () => void) => (
    <div className="flex h-full flex-col">
      {/* ROBO Admin Brand Header */}
      <div className="border-brand-accent/25 flex items-center justify-between border-b px-4 py-4">
        <Link
          href={`/${locale}/admin`}
          onClick={() => onNavigate?.()}
          className="flex items-center gap-2.5"
        >
          <div className="rounded-md bg-white px-2 py-1 shadow-xs">
            <div className="relative flex h-6 w-16 items-center justify-center overflow-hidden">
              <Image
                src="/images/brand/robo-logo.jpg"
                alt="ROBO"
                width={64}
                height={24}
                className="h-14 w-16 object-cover object-center"
              />
            </div>
          </div>
          <div className="flex flex-col text-start">
            <span className="text-text-inverse text-sm font-bold">{copy.brandTitle}</span>
            <span className="text-brand-accent text-[11px] font-medium">{copy.brandSubtitle}</span>
          </div>
        </Link>
        {onNavigate ? (
          <button
            type="button"
            onClick={() => onNavigate?.()}
            aria-label={copy.nav.closeSidebar}
            className="text-text-inverse/80 hover:text-text-inverse rounded-md p-1.5"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        ) : null}
      </div>

      {/* Scrollable Navigation Groups */}
      <nav
        aria-label={copy.brandTitle}
        className="flex-1 space-y-5 overflow-y-auto px-3 py-4 text-start"
      >
        {/* Core */}
        <div>
          <p className="text-brand-accent/80 mb-2 px-2.5 text-[11px] font-semibold tracking-wider uppercase">
            {copy.navGroups.core}
          </p>
          <Link
            href={`/${locale}/admin`}
            onClick={() => onNavigate?.()}
            aria-current={isActive(`/${locale}/admin`) ? "page" : undefined}
            className={cn(
              "flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors",
              isActive(`/${locale}/admin`)
                ? "bg-brand-secondary text-brand-accent border-brand-accent border-s-2"
                : "text-text-inverse/85 hover:bg-brand-secondary/70 hover:text-text-inverse",
            )}
          >
            <LayoutDashboard className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{copy.nav.overview}</span>
          </Link>
        </div>

        {/* Organization (Live in Phase 6) */}
        {canViewMembers || canViewCommittees || canViewLeadership ? (
          <div>
            <p className="text-brand-accent/80 mb-2 px-2.5 text-[11px] font-semibold tracking-wider uppercase">
              {locale === "ar" ? "الهيكل التنظيمي" : "Organization"}
            </p>
            <div className="flex flex-col gap-1">
              {canViewMembers ? (
                <Link
                  href={`/${locale}/admin/members`}
                  onClick={() => onNavigate?.()}
                  aria-current={isActive(`/${locale}/admin/members`) ? "page" : undefined}
                  className={cn(
                    "flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors",
                    isActive(`/${locale}/admin/members`)
                      ? "bg-brand-secondary text-brand-accent border-brand-accent border-s-2"
                      : "text-text-inverse/85 hover:bg-brand-secondary/70 hover:text-text-inverse",
                  )}
                >
                  <Users className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{locale === "ar" ? "الأعضاء" : "Members"}</span>
                </Link>
              ) : null}

              {canViewCommittees ? (
                <Link
                  href={`/${locale}/admin/committees`}
                  onClick={() => onNavigate?.()}
                  aria-current={isActive(`/${locale}/admin/committees`) ? "page" : undefined}
                  className={cn(
                    "flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors",
                    isActive(`/${locale}/admin/committees`)
                      ? "bg-brand-secondary text-brand-accent border-brand-accent border-s-2"
                      : "text-text-inverse/85 hover:bg-brand-secondary/70 hover:text-text-inverse",
                  )}
                >
                  <UsersRound className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{locale === "ar" ? "اللجان" : "Committees"}</span>
                </Link>
              ) : null}

              {canViewLeadership ? (
                <Link
                  href={`/${locale}/admin/leadership`}
                  onClick={() => onNavigate?.()}
                  aria-current={isActive(`/${locale}/admin/leadership`) ? "page" : undefined}
                  className={cn(
                    "flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors",
                    isActive(`/${locale}/admin/leadership`)
                      ? "bg-brand-secondary text-brand-accent border-brand-accent border-s-2"
                      : "text-text-inverse/85 hover:bg-brand-secondary/70 hover:text-text-inverse",
                  )}
                >
                  <Award className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{locale === "ar" ? "القيادة" : "Leadership"}</span>
                </Link>
              ) : null}
            </div>
          </div>
        ) : null}

        {/* Operations (Live in Phases 7–13) */}
        {canViewRecruitment ||
        canViewPoints ||
        canViewTasks ||
        canViewEvents ||
        canViewCompetitions ||
        canViewTelegram ||
        canViewAnnouncements ||
        canViewCms ? (
          <div>
            <p className="text-brand-accent/80 mb-2 px-2.5 text-[11px] font-semibold tracking-wider uppercase">
              {locale === "ar" ? "العمليات والأنشطة" : "Operations"}
            </p>
            <div className="flex flex-col gap-1">
              {canViewRecruitment ? (
                <Link
                  href={`/${locale}/admin/recruitment`}
                  onClick={() => onNavigate?.()}
                  aria-current={isActive(`/${locale}/admin/recruitment`) ? "page" : undefined}
                  className={cn(
                    "flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors",
                    isActive(`/${locale}/admin/recruitment`)
                      ? "bg-brand-secondary text-brand-accent border-brand-accent border-s-2"
                      : "text-text-inverse/85 hover:bg-brand-secondary/70 hover:text-text-inverse",
                  )}
                >
                  <UserPlus className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{locale === "ar" ? "التقديم والقبول" : "Recruitment"}</span>
                </Link>
              ) : null}

              {canViewPoints ? (
                <Link
                  href={`/${locale}/admin/points`}
                  onClick={() => onNavigate?.()}
                  aria-current={isActive(`/${locale}/admin/points`) ? "page" : undefined}
                  className={cn(
                    "flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors",
                    isActive(`/${locale}/admin/points`)
                      ? "bg-brand-secondary text-brand-accent border-brand-accent border-s-2"
                      : "text-text-inverse/85 hover:bg-brand-secondary/70 hover:text-text-inverse",
                  )}
                >
                  <Award className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{locale === "ar" ? "النقاط والرتب" : "Points & Ranks"}</span>
                </Link>
              ) : null}

              {canViewTasks ? (
                <Link
                  href={`/${locale}/admin/tasks`}
                  onClick={() => onNavigate?.()}
                  aria-current={isActive(`/${locale}/admin/tasks`) ? "page" : undefined}
                  className={cn(
                    "flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors",
                    isActive(`/${locale}/admin/tasks`)
                      ? "bg-brand-secondary text-brand-accent border-brand-accent border-s-2"
                      : "text-text-inverse/85 hover:bg-brand-secondary/70 hover:text-text-inverse",
                  )}
                >
                  <CheckSquare className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{locale === "ar" ? "المهام" : "Tasks"}</span>
                </Link>
              ) : null}

              {canViewEvents ? (
                <Link
                  href={`/${locale}/admin/events`}
                  onClick={() => onNavigate?.()}
                  aria-current={isActive(`/${locale}/admin/events`) ? "page" : undefined}
                  className={cn(
                    "flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors",
                    isActive(`/${locale}/admin/events`)
                      ? "bg-brand-secondary text-brand-accent border-brand-accent border-s-2"
                      : "text-text-inverse/85 hover:bg-brand-secondary/70 hover:text-text-inverse",
                  )}
                >
                  <Calendar className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{locale === "ar" ? "الفعاليات والحضور" : "Events & Attendance"}</span>
                </Link>
              ) : null}

              {canViewCompetitions ? (
                <Link
                  href={`/${locale}/admin/competitions`}
                  onClick={() => onNavigate?.()}
                  aria-current={isActive(`/${locale}/admin/competitions`) ? "page" : undefined}
                  className={cn(
                    "flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors",
                    isActive(`/${locale}/admin/competitions`)
                      ? "bg-brand-secondary text-brand-accent border-brand-accent border-s-2"
                      : "text-text-inverse/85 hover:bg-brand-secondary/70 hover:text-text-inverse",
                  )}
                >
                  <Trophy className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{locale === "ar" ? "المسابقات" : "Competitions"}</span>
                </Link>
              ) : null}

              {canViewAnnouncements ? (
                <Link
                  href={`/${locale}/admin/announcements`}
                  onClick={() => onNavigate?.()}
                  aria-current={isActive(`/${locale}/admin/announcements`) ? "page" : undefined}
                  className={cn(
                    "flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors",
                    isActive(`/${locale}/admin/announcements`)
                      ? "bg-brand-secondary text-brand-accent border-brand-accent border-s-2"
                      : "text-text-inverse/85 hover:bg-brand-secondary/70 hover:text-text-inverse",
                  )}
                >
                  <Megaphone className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{locale === "ar" ? "الإعلانات" : "Announcements"}</span>
                </Link>
              ) : null}

              {canViewTelegram ? (
                <Link
                  href={`/${locale}/admin/telegram`}
                  onClick={() => onNavigate?.()}
                  aria-current={isActive(`/${locale}/admin/telegram`) ? "page" : undefined}
                  className={cn(
                    "flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors",
                    isActive(`/${locale}/admin/telegram`)
                      ? "bg-brand-secondary text-brand-accent border-brand-accent border-s-2"
                      : "text-text-inverse/85 hover:bg-brand-secondary/70 hover:text-text-inverse",
                  )}
                >
                  <Send className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{locale === "ar" ? "تيليجرام" : "Telegram"}</span>
                </Link>
              ) : null}

              {canViewCms ? (
                <Link
                  href={`/${locale}/admin/cms`}
                  onClick={() => onNavigate?.()}
                  aria-current={isActive(`/${locale}/admin/cms`) ? "page" : undefined}
                  className={cn(
                    "flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors",
                    isActive(`/${locale}/admin/cms`)
                      ? "bg-brand-secondary text-brand-accent border-brand-accent border-s-2"
                      : "text-text-inverse/85 hover:bg-brand-secondary/70 hover:text-text-inverse",
                  )}
                >
                  <FileText className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{locale === "ar" ? "إدارة المحتوى (CMS)" : "CMS"}</span>
                </Link>
              ) : null}
            </div>
          </div>
        ) : null}

        {/* Governance & Security */}
        {canViewRoles || canViewUsers || canViewAudit || canViewSettings ? (
          <div>
            <p className="text-brand-accent/80 mb-2 px-2.5 text-[11px] font-semibold tracking-wider uppercase">
              {copy.navGroups.governance}
            </p>
            <div className="flex flex-col gap-1">
              {canViewRoles ? (
                <Link
                  href={`/${locale}/admin/roles`}
                  onClick={() => onNavigate?.()}
                  aria-current={isActive(`/${locale}/admin/roles`) ? "page" : undefined}
                  className={cn(
                    "flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors",
                    isActive(`/${locale}/admin/roles`)
                      ? "bg-brand-secondary text-brand-accent border-brand-accent border-s-2"
                      : "text-text-inverse/85 hover:bg-brand-secondary/70 hover:text-text-inverse",
                  )}
                >
                  <Shield className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{copy.nav.roles}</span>
                </Link>
              ) : null}

              {canViewUsers ? (
                <Link
                  href={`/${locale}/admin/users`}
                  onClick={() => onNavigate?.()}
                  aria-current={isActive(`/${locale}/admin/users`) ? "page" : undefined}
                  className={cn(
                    "flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors",
                    isActive(`/${locale}/admin/users`)
                      ? "bg-brand-secondary text-brand-accent border-brand-accent border-s-2"
                      : "text-text-inverse/85 hover:bg-brand-secondary/70 hover:text-text-inverse",
                  )}
                >
                  <KeyRound className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{locale === "ar" ? "المستخدمون والاستثناءات" : "Users & Overrides"}</span>
                </Link>
              ) : null}

              {canViewAudit ? (
                <Link
                  href={`/${locale}/admin/audit-logs`}
                  onClick={() => onNavigate?.()}
                  aria-current={isActive(`/${locale}/admin/audit-logs`) ? "page" : undefined}
                  className={cn(
                    "flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors",
                    isActive(`/${locale}/admin/audit-logs`)
                      ? "bg-brand-secondary text-brand-accent border-brand-accent border-s-2"
                      : "text-text-inverse/85 hover:bg-brand-secondary/70 hover:text-text-inverse",
                  )}
                >
                  <Activity className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{copy.nav.auditLogs}</span>
                </Link>
              ) : null}

              {canViewSettings ? (
                <Link
                  href={`/${locale}/admin/settings`}
                  onClick={() => onNavigate?.()}
                  aria-current={isActive(`/${locale}/admin/settings`) ? "page" : undefined}
                  className={cn(
                    "flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors",
                    isActive(`/${locale}/admin/settings`)
                      ? "bg-brand-secondary text-brand-accent border-brand-accent border-s-2"
                      : "text-text-inverse/85 hover:bg-brand-secondary/70 hover:text-text-inverse",
                  )}
                >
                  <Settings className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{copy.nav.settings}</span>
                </Link>
              ) : null}
            </div>
          </div>
        ) : null}

        {/* Planned Community Modules (Phases 6-14) */}
        <div>
          <p className="text-brand-accent/80 mb-2 px-2.5 text-[11px] font-semibold tracking-wider uppercase">
            {copy.navGroups.planned}
          </p>
          <div className="flex flex-col gap-0.5">
            {plannedItems.map((mod) => {
              const Icon = PLANNED_ICONS[mod.slug] ?? LayoutDashboard;
              const href = `/${locale}/admin/modules/${mod.slug}`;
              const active = isActive(href);
              return (
                <Link
                  key={mod.slug}
                  href={href}
                  onClick={() => onNavigate?.()}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-sm transition-colors",
                    active
                      ? "bg-brand-secondary text-brand-accent"
                      : "text-text-inverse/70 hover:bg-brand-secondary/60 hover:text-text-inverse",
                  )}
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span className="truncate">{locale === "ar" ? mod.titleAr : mod.titleEn}</span>
                  </span>
                  <span className="border-brand-accent/30 bg-brand-primary/70 text-brand-accent shrink-0 rounded px-1.5 py-0.5 text-[10px] font-medium">
                    {locale === "ar" ? mod.phaseLabelAr : mod.phaseLabelEn}
                  </span>
                </Link>
              );
            })}
          </div>
        </div>

        {/* Deferred Modules (Projects & Learning) */}
        <div>
          <p className="text-brand-accent/80 mb-2 px-2.5 text-[11px] font-semibold tracking-wider uppercase">
            {copy.navGroups.deferred}
          </p>
          <div className="flex flex-col gap-0.5">
            {deferredItems.map((mod) => {
              const Icon = PLANNED_ICONS[mod.slug] ?? FolderKanban;
              const href = `/${locale}/admin/modules/${mod.slug}`;
              return (
                <Link
                  key={mod.slug}
                  href={href}
                  onClick={() => onNavigate?.()}
                  className="text-text-inverse/60 hover:bg-brand-secondary/60 hover:text-text-inverse flex items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-sm transition-colors"
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span className="truncate">{locale === "ar" ? mod.titleAr : mod.titleEn}</span>
                  </span>
                  <span className="border-text-inverse/20 text-text-inverse/70 shrink-0 rounded border px-1.5 py-0.5 text-[10px]">
                    {copy.nav.comingSoonBadge}
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      </nav>

      {/* Sidebar Footer Links */}
      <div className="border-brand-accent/25 flex flex-col gap-1 border-t p-3 text-sm">
        <Link
          href={`/${locale}/account/security`}
          onClick={() => onNavigate?.()}
          className="text-text-inverse/80 hover:bg-brand-secondary/70 hover:text-text-inverse flex items-center gap-2 rounded-lg px-2.5 py-2 transition-colors"
        >
          <KeyRound className="h-4 w-4" aria-hidden="true" />
          <span>{copy.nav.accountSecurity}</span>
        </Link>
        <Link
          href={`/${locale}`}
          onClick={() => onNavigate?.()}
          className="text-text-inverse/80 hover:bg-brand-secondary/70 hover:text-text-inverse flex items-center gap-2 rounded-lg px-2.5 py-2 transition-colors"
        >
          <ExternalLink className="h-4 w-4" aria-hidden="true" />
          <span>{copy.nav.publicWebsite}</span>
        </Link>
      </div>
    </div>
  );

  return (
    <div className="bg-surface-secondary flex min-h-dvh w-full">
      {/* Desktop Persistent Sidebar */}
      <aside className="border-brand-accent/25 bg-brand-primary text-text-inverse hidden w-68 shrink-0 border-e lg:block">
        {renderNavContent()}
      </aside>

      {/* Mobile Drawer Sidebar */}
      {mobileOpen ? (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/50"
            aria-hidden="true"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="bg-brand-primary text-text-inverse relative z-10 flex w-72 max-w-[85vw] flex-col shadow-xl">
            {renderNavContent(() => setMobileOpen(false))}
          </aside>
        </div>
      ) : null}

      {/* Main Admin Workspace Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Admin Top Bar */}
        <header className="border-border bg-background sticky top-0 z-30 flex flex-wrap items-center justify-between gap-3 border-b px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label={copy.nav.openSidebar}
              className="border-border text-brand-primary hover:bg-surface-secondary inline-flex h-9 w-9 items-center justify-center rounded-md border lg:hidden"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>
            <div className="flex min-w-0 flex-col text-start">
              <span className="text-brand-primary truncate text-sm font-semibold">
                {copy.brandTitle} · {copy.brandSubtitle}
              </span>
              <span className="type-caption text-muted-foreground truncate">
                {user.displayName} (@{user.username})
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {user.roles.slice(0, 2).map((role) => (
              <Badge key={role} variant="accent" className="hidden sm:inline-flex">
                {role}
              </Badge>
            ))}
            <LanguageSwitcher locale={locale} ariaLabel={copy.nav.overview} />
            <form action={logoutAction}>
              <input type="hidden" name="locale" value={locale} />
              <Button
                type="submit"
                variant="outline"
                size="sm"
                leadingIcon={<LogOut className="h-3.5 w-3.5" aria-hidden="true" />}
              >
                {copy.nav.signOut}
              </Button>
            </form>
          </div>
        </header>

        {/* Page Content */}
        <div className="flex-1 p-4 sm:p-6 lg:p-8">{children}</div>
      </div>
    </div>
  );
}

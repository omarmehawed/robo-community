"use client";

import {
  Activity,
  Award,
  BookOpen,
  Calendar,
  CheckSquare,
  ExternalLink,
  FileText,
  FolderKanban,
  KeyRound,
  LayoutDashboard,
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
import { SidebarUserCard, TopbarAvatarMenu, TopbarNotificationsMenu } from "@/components/shared";
import { type AdminCopy } from "@/content/admin/copy";
import { type Locale } from "@/i18n";
import { PERMISSIONS } from "@/modules/rbac";
import { cn } from "@/lib/utilities";

export interface AdminShellProps {
  locale: Locale;
  copy: AdminCopy;
  user: {
    displayName: string;
    username: string;
    avatarFileId?: string | null | undefined;
    functionalRole?: string | null | undefined;
    committeeName?: string | null | undefined;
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
  const canViewTelegram =
    isSuperAdmin ||
    user.permissions.includes(PERMISSIONS.TELEGRAM_VIEW) ||
    user.permissions.includes(PERMISSIONS.TELEGRAM_CONFIG_VIEW) ||
    user.permissions.includes(PERMISSIONS.NOTIFICATION_MESSAGES_VIEW);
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

  const renderNavContent = (onNavigate?: () => void) => (
    <div className="flex h-full flex-col overflow-hidden">
      {/* ROBO Admin Brand Header */}
      <div className="border-brand-accent/25 flex shrink-0 items-center justify-between border-b px-4 py-4">
        <Link
          href={`/${locale}/admin`}
          onClick={() => onNavigate?.()}
          className="flex items-center gap-2.5"
        >
          <Image
            src="/images/brand/robo-logo.png"
            alt="ROBO"
            width={96}
            height={36}
            className="h-9 w-24 shrink-0 object-contain"
          />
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
        className="sidebar-scroll flex-1 space-y-5 overflow-y-auto px-3 py-4 text-start"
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

        {/* Account Settings & Public Website moved up into sidebar */}
        <div className="border-brand-accent/20 space-y-1 border-t pt-4">
          <p className="text-brand-accent/80 mb-2 px-2.5 text-[11px] font-semibold tracking-wider uppercase">
            {locale === "ar" ? "الحساب والتنقل" : "Account & Navigation"}
          </p>
          <Link
            href={`/${locale}/settings`}
            onClick={() => onNavigate?.()}
            className="text-text-inverse/85 hover:bg-brand-secondary/70 hover:text-text-inverse flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors"
          >
            <KeyRound className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{locale === "ar" ? "إعدادات الحساب" : "Account Settings"}</span>
          </Link>
          <Link
            href={`/${locale}`}
            onClick={() => onNavigate?.()}
            className="text-text-inverse/85 hover:bg-brand-secondary/70 hover:text-text-inverse flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors"
          >
            <ExternalLink className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{copy.nav.publicWebsite}</span>
          </Link>
        </div>

        {/* Coming Soon (Non-Interactive) */}
        <div className="flex flex-col gap-0.5 pt-2">
          <span className="text-text-inverse/40 flex cursor-not-allowed items-center justify-between gap-2.5 px-2.5 py-1.5 text-sm">
            <span className="flex min-w-0 items-center gap-2.5">
              <FolderKanban className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="truncate">{locale === "ar" ? "المشاريع" : "Projects"}</span>
            </span>
            <span className="border-text-inverse/20 text-text-inverse/50 shrink-0 rounded border px-1.5 py-0.5 text-[10px]">
              {copy.nav.comingSoonBadge}
            </span>
          </span>
          <span className="text-text-inverse/40 flex cursor-not-allowed items-center justify-between gap-2.5 px-2.5 py-1.5 text-sm">
            <span className="flex min-w-0 items-center gap-2.5">
              <BookOpen className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="truncate">{locale === "ar" ? "التعلم" : "Learning"}</span>
            </span>
            <span className="border-text-inverse/20 text-text-inverse/50 shrink-0 rounded border px-1.5 py-0.5 text-[10px]">
              {copy.nav.comingSoonBadge}
            </span>
          </span>
        </div>
      </nav>

      {/* Bottom User Card (Avatar + Name + Super Admin / Functional Role + Committee) */}
      <SidebarUserCard
        locale={locale}
        displayName={user.displayName}
        avatarFileId={user.avatarFileId}
        systemRole={user.systemRole}
        functionalRole={user.functionalRole}
        committeeName={user.committeeName}
        onNavigate={onNavigate}
      />
    </div>
  );

  return (
    <div className="bg-surface-secondary flex h-dvh w-full overflow-hidden">
      {/* Desktop Persistent Sidebar (Independent Scroll) */}
      <aside className="border-brand-accent/25 bg-brand-primary text-text-inverse hidden h-dvh w-68 shrink-0 overflow-hidden border-e lg:flex lg:flex-col">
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
          <aside className="bg-brand-primary text-text-inverse relative z-10 flex h-dvh w-72 max-w-[85vw] flex-col overflow-hidden shadow-xl">
            {renderNavContent(() => setMobileOpen(false))}
          </aside>
        </div>
      ) : null}

      {/* Main Admin Workspace Column (Independent Scroll) */}
      <div className="flex h-dvh min-w-0 flex-1 flex-col overflow-hidden">
        {/* Admin Top Bar */}
        <header className="border-border bg-background z-30 flex shrink-0 flex-wrap items-center justify-between gap-3 border-b px-4 py-3 sm:px-6">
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
              <span className="text-text-primary truncate text-sm font-semibold">
                {copy.brandTitle} · {copy.brandSubtitle}
              </span>
              <span className="type-caption text-muted-foreground truncate">
                {user.displayName} (@{user.username})
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <TopbarNotificationsMenu locale={locale} username={user.username} />
            <LanguageSwitcher locale={locale} ariaLabel={copy.nav.overview} />
            <TopbarAvatarMenu
              locale={locale}
              displayName={user.displayName}
              username={user.username}
              avatarFileId={user.avatarFileId}
            />
          </div>
        </header>

        {/* Independently Scrollable Page Content */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">{children}</div>
      </div>
    </div>
  );
}

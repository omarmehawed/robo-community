"use client";

import {
  Award,
  Bell,
  BookOpen,
  CheckSquare,
  ExternalLink,
  FolderKanban,
  LayoutDashboard,
  Menu,
  Settings,
  Shield,
  Trophy,
  X,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { type ReactNode, useState } from "react";
import { LanguageSwitcher } from "@/components/public";
import { SidebarUserCard, TopbarAvatarMenu, TopbarNotificationsMenu } from "@/components/shared";
import { type AuthCopy } from "@/content/auth/copy";
import { type Locale } from "@/i18n";
import { cn } from "@/lib/utilities";

export interface WorkspaceShellProps {
  locale: Locale;
  copy: AuthCopy;
  user: {
    displayName: string;
    username: string;
    avatarFileId?: string | null | undefined;
    systemRole?: string | null | undefined;
    functionalRole?: string | null | undefined;
    committeeName?: string | null | undefined;
    roles: readonly string[];
  };
  access: {
    canViewOwnTasks: boolean;
    canViewOwnPoints: boolean;
    canViewOwnCompetitions: boolean;
    canAccessAdmin: boolean;
  };
  children: ReactNode;
}

export function WorkspaceShell({ locale, copy, user, access, children }: WorkspaceShellProps) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const isAr = locale === "ar";
  void copy;

  const isActive = (href: string) =>
    href === `/${locale}/workspace`
      ? pathname === href
      : pathname === href || pathname.startsWith(`${href}/`);

  const navItems = [
    {
      href: `/${locale}/workspace`,
      label: isAr ? "نظرة عامة" : "Overview",
      icon: LayoutDashboard,
      visible: true,
    },
    {
      href: `/${locale}/workspace/tasks`,
      label: isAr ? "مهامي" : "Tasks",
      icon: CheckSquare,
      visible: access.canViewOwnTasks,
    },
    {
      href: `/${locale}/workspace/points`,
      label: isAr ? "النقاط والرتبة" : "Points & Rank",
      icon: Award,
      visible: access.canViewOwnPoints,
    },
    {
      href: `/${locale}/workspace/competitions`,
      label: isAr ? "المسابقات" : "Competitions",
      icon: Trophy,
      visible: access.canViewOwnCompetitions,
    },
    {
      href: `/${locale}/workspace/notifications`,
      label: isAr ? "الإشعارات" : "Notifications",
      icon: Bell,
      visible: true,
    },
  ].filter((item) => item.visible);

  const renderNavContent = (onNavigate?: () => void) => (
    <div className="flex h-full flex-col overflow-hidden">
      {/* Brand Header */}
      <div className="border-brand-accent/25 flex shrink-0 items-center justify-between border-b px-4 py-4">
        <Link
          href={`/${locale}/workspace`}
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
            <span className="text-text-inverse text-sm font-bold">
              {isAr ? "مساحة العضو" : "Workspace"}
            </span>
            <span className="text-brand-accent text-[11px] font-medium">ROBO Ecosystem</span>
          </div>
        </Link>
        {onNavigate ? (
          <button
            type="button"
            onClick={() => onNavigate?.()}
            aria-label={isAr ? "إغلاق القائمة" : "Close sidebar"}
            className="text-text-inverse/80 hover:text-text-inverse rounded-md p-1.5"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        ) : null}
      </div>

      {/* Independently Scrollable Workspace Navigation */}
      <nav
        aria-label={isAr ? "تنقل مساحة العضو" : "Workspace navigation"}
        className="sidebar-scroll flex-1 space-y-1 overflow-y-auto px-3 py-4 text-start"
      >
        <p className="text-brand-accent/80 mb-2 px-2.5 text-[11px] font-semibold tracking-wider uppercase">
          {isAr ? "مساحة العمل" : "My Workspace"}
        </p>
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => onNavigate?.()}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors",
                active
                  ? "bg-brand-secondary text-brand-accent border-brand-accent border-s-2"
                  : "text-text-inverse/85 hover:bg-brand-secondary/70 hover:text-text-inverse",
              )}
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{item.label}</span>
            </Link>
          );
        })}

        {/* Account Settings, Admin Control & Public Website moved up into sidebar */}
        <div className="border-brand-accent/20 mt-4 space-y-1 border-t pt-4">
          <p className="text-brand-accent/80 mb-2 px-2.5 text-[11px] font-semibold tracking-wider uppercase">
            {isAr ? "الحساب والتنقل" : "Account & Navigation"}
          </p>
          <Link
            href={`/${locale}/settings`}
            onClick={() => onNavigate?.()}
            aria-current={isActive(`/${locale}/settings`) ? "page" : undefined}
            className={cn(
              "flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors",
              isActive(`/${locale}/settings`)
                ? "bg-brand-secondary text-brand-accent border-brand-accent border-s-2"
                : "text-text-inverse/85 hover:bg-brand-secondary/70 hover:text-text-inverse",
            )}
          >
            <Settings className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{isAr ? "إعدادات الحساب" : "Account Settings"}</span>
          </Link>
          {access.canAccessAdmin ? (
            <Link
              href={`/${locale}/admin`}
              onClick={() => onNavigate?.()}
              className="text-brand-accent hover:bg-brand-secondary/70 flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors"
            >
              <Shield className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{isAr ? "لوحة التحكم" : "Admin Control"}</span>
            </Link>
          ) : null}
          <Link
            href={`/${locale}`}
            onClick={() => onNavigate?.()}
            className="text-text-inverse/85 hover:bg-brand-secondary/70 hover:text-text-inverse flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors"
          >
            <ExternalLink className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{isAr ? "الموقع العام" : "Public Website"}</span>
          </Link>
        </div>

        {/* Coming Soon (Non-Interactive) */}
        <div className="flex flex-col gap-0.5 pt-3">
          <span className="text-text-inverse/40 flex cursor-not-allowed items-center justify-between gap-2.5 px-2.5 py-1.5 text-sm">
            <span className="flex min-w-0 items-center gap-2.5">
              <FolderKanban className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="truncate">{isAr ? "المشاريع" : "Projects"}</span>
            </span>
            <span className="border-text-inverse/20 text-text-inverse/50 shrink-0 rounded border px-1.5 py-0.5 text-[10px]">
              {isAr ? "قريباً" : "Coming Soon"}
            </span>
          </span>
          <span className="text-text-inverse/40 flex cursor-not-allowed items-center justify-between gap-2.5 px-2.5 py-1.5 text-sm">
            <span className="flex min-w-0 items-center gap-2.5">
              <BookOpen className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="truncate">{isAr ? "التعلم" : "Learning"}</span>
            </span>
            <span className="border-text-inverse/20 text-text-inverse/50 shrink-0 rounded border px-1.5 py-0.5 text-[10px]">
              {isAr ? "قريباً" : "Coming Soon"}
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
      <aside className="border-brand-accent/25 bg-brand-primary text-text-inverse hidden h-dvh w-64 shrink-0 overflow-hidden border-e lg:flex lg:flex-col">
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

      {/* Main Workspace Column (Independent Scroll) */}
      <div className="flex h-dvh min-w-0 flex-1 flex-col overflow-hidden">
        {/* Top Bar */}
        <header className="border-border bg-background z-30 flex shrink-0 flex-wrap items-center justify-between gap-3 border-b px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label={isAr ? "فتح القائمة" : "Open sidebar"}
              className="border-border text-brand-primary hover:bg-surface-secondary inline-flex h-9 w-9 items-center justify-center rounded-md border lg:hidden"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>
            <div className="flex min-w-0 flex-col text-start">
              <span className="text-text-primary truncate text-sm font-semibold">
                {user.displayName}
              </span>
              <span className="type-caption text-muted-foreground truncate">@{user.username}</span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <TopbarNotificationsMenu locale={locale} username={user.username} />
            <LanguageSwitcher
              locale={locale}
              ariaLabel={isAr ? "تغيير اللغة" : "Switch language"}
            />
            <TopbarAvatarMenu
              locale={locale}
              displayName={user.displayName}
              username={user.username}
              avatarFileId={user.avatarFileId}
            />
          </div>
        </header>

        {/* Independently Scrollable Main Content */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}

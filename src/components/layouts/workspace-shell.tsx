"use client";

import {
  Award,
  Bell,
  BookOpen,
  CheckSquare,
  ExternalLink,
  FolderKanban,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Menu,
  Shield,
  Trophy,
  X,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { type ReactNode, useState } from "react";
import { LanguageSwitcher } from "@/components/public";
import { Badge, Button } from "@/components/ui";
import { type AuthCopy } from "@/content/auth/copy";
import { type Locale } from "@/i18n";
import { cn } from "@/lib/utilities";
import { logoutAction } from "@/modules/auth";

export interface WorkspaceShellProps {
  locale: Locale;
  copy: AuthCopy;
  user: {
    displayName: string;
    username: string;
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
    <div className="flex h-full flex-col">
      {/* Brand Header */}
      <div className="border-brand-accent/25 flex items-center justify-between border-b px-4 py-4">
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

      {/* Workspace Navigation */}
      <nav
        aria-label={isAr ? "تنقل مساحة العضو" : "Workspace navigation"}
        className="flex-1 space-y-1 overflow-y-auto px-3 py-4 text-start"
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

      {/* Footer Links */}
      <div className="border-brand-accent/25 flex flex-col gap-1 border-t p-3 text-sm">
        <Link
          href={`/${locale}/account/security`}
          onClick={() => onNavigate?.()}
          className="text-text-inverse/80 hover:bg-brand-secondary/70 hover:text-text-inverse flex items-center gap-2 rounded-lg px-2.5 py-2 transition-colors"
        >
          <KeyRound className="h-4 w-4" aria-hidden="true" />
          <span>{isAr ? "أمان الحساب" : "Account Security"}</span>
        </Link>
        {access.canAccessAdmin ? (
          <Link
            href={`/${locale}/admin`}
            onClick={() => onNavigate?.()}
            className="text-brand-accent hover:bg-brand-secondary/70 flex items-center gap-2 rounded-lg px-2.5 py-2 font-medium transition-colors"
          >
            <Shield className="h-4 w-4" aria-hidden="true" />
            <span>{isAr ? "لوحة التحكم" : "Admin Control"}</span>
          </Link>
        ) : null}
        <Link
          href={`/${locale}`}
          onClick={() => onNavigate?.()}
          className="text-text-inverse/80 hover:bg-brand-secondary/70 hover:text-text-inverse flex items-center gap-2 rounded-lg px-2.5 py-2 transition-colors"
        >
          <ExternalLink className="h-4 w-4" aria-hidden="true" />
          <span>{isAr ? "الموقع العام" : "Public Website"}</span>
        </Link>
      </div>
    </div>
  );

  return (
    <div className="bg-surface-secondary flex min-h-dvh w-full">
      {/* Desktop Persistent Sidebar */}
      <aside className="border-brand-accent/25 bg-brand-primary text-text-inverse hidden w-64 shrink-0 border-e lg:block">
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

      {/* Main Workspace Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar */}
        <header className="border-border bg-background sticky top-0 z-30 flex flex-wrap items-center justify-between gap-3 border-b px-4 py-3 sm:px-6">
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
              <span className="text-brand-primary truncate text-sm font-semibold">
                {user.displayName}
              </span>
              <span className="type-caption text-muted-foreground truncate">@{user.username}</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {user.roles.slice(0, 2).map((role) => (
              <Badge key={role} variant="accent" className="hidden sm:inline-flex">
                {role}
              </Badge>
            ))}
            <LanguageSwitcher
              locale={locale}
              ariaLabel={isAr ? "تغيير اللغة" : "Switch language"}
            />
            <form action={logoutAction}>
              <input type="hidden" name="locale" value={locale} />
              <Button
                type="submit"
                variant="outline"
                size="sm"
                leadingIcon={<LogOut className="h-3.5 w-3.5" aria-hidden="true" />}
              >
                {copy.common.signOut}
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

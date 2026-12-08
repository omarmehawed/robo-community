"use client";

import { Bell, Lock, Mail, Sliders, User as UserIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Avatar } from "@/components/ui";
import { type Locale } from "@/i18n";
import { cn } from "@/lib/utilities";
import { formatDisplayRoleLabel } from "./sidebar-user-card";

export interface ProfileHeaderCardProps {
  locale: Locale;
  displayName: string;
  username: string;
  email: string | null;
  avatarFileId: string | null;
  systemRole: string;
  functionalRole: string | null;
  committeeName: string | null;
}

export function ProfileHeaderCard({
  locale,
  displayName,
  username,
  email,
  avatarFileId,
  systemRole,
  functionalRole,
  committeeName,
}: ProfileHeaderCardProps) {
  const isAr = locale === "ar";
  const pathname = usePathname();
  const isSuperAdmin = systemRole === "SUPER_ADMIN";
  const roleLabel = formatDisplayRoleLabel(systemRole, functionalRole, locale);

  const tabs = [
    {
      href: `/${locale}/profile`,
      label: isAr ? "ملفي الشخصي" : "My Profile",
      icon: UserIcon,
      exact: true,
    },
    {
      href: `/${locale}/settings`,
      label: isAr ? "إعدادات الحساب" : "Account Settings",
      icon: Sliders,
      exact: true,
    },
    {
      href: `/${locale}/settings/security`,
      label: isAr ? "الأمان والجلسات" : "Security & Sessions",
      icon: Lock,
      exact: false,
    },
    {
      href: `/${locale}/settings/notifications`,
      label: isAr ? "الإشعارات" : "Notifications",
      icon: Bell,
      exact: false,
    },
  ];

  return (
    <div className="border-border overflow-hidden rounded-xl border shadow-sm">
      {/* Large Navy-Blue Hero Card */}
      <div className="bg-brand-primary px-6 py-6 text-white">
        <div className="flex flex-wrap items-center gap-4">
          <Avatar
            {...(avatarFileId ? { src: `/api/files/${avatarFileId}` } : {})}
            alt={displayName}
            fallback={displayName.slice(0, 2).toUpperCase()}
            size="lg"
            className="border-brand-accent/60 h-16 w-16 border-2 text-lg"
          />
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-2xl font-bold tracking-tight text-white">{displayName}</h1>
            <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs">
              <span className="bg-brand-accent/20 text-brand-accent rounded-full px-2.5 py-0.5 font-semibold">
                {roleLabel}
              </span>
              {!isSuperAdmin && committeeName ? (
                <span className="rounded-full bg-white/15 px-2.5 py-0.5 font-medium text-white/95">
                  {committeeName}
                </span>
              ) : null}
              <span className="font-mono text-white/75">@{username}</span>
            </div>
            {email ? (
              <p className="mt-2 inline-flex items-center gap-1.5 text-sm text-white/85">
                <Mail className="text-brand-accent h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{email}</span>
              </p>
            ) : null}
          </div>
        </div>
      </div>

      {/* Consistent Fixed Tab Navigation */}
      <nav
        aria-label={
          isAr ? "أقسام الملف الشخصي والإعدادات" : "Profile and account settings sections"
        }
        className="bg-surface flex flex-wrap items-center gap-1 px-4 py-2.5"
      >
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = tab.exact
            ? pathname === tab.href
            : pathname === tab.href || pathname.startsWith(`${tab.href}/`);
          return (
            <Link
              key={tab.href}
              href={tab.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-medium transition-colors",
                active
                  ? "bg-brand-primary text-white"
                  : "text-text-secondary hover:bg-surface-secondary hover:text-text-primary",
              )}
            >
              <Icon
                className={cn("h-4 w-4", active ? "text-brand-accent" : "text-muted-foreground")}
                aria-hidden="true"
              />
              <span>{tab.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}

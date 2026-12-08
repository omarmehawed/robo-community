"use client";

import Link from "next/link";
import { Avatar } from "@/components/ui";
import { type Locale } from "@/i18n";

const FUNCTIONAL_ROLE_LABELS: Record<string, { en: string; ar: string }> = {
  BOARD_HEAD: { en: "Board Head", ar: "رئيس مجلس الإدارة" },
  BOARD_VICE_HEAD: { en: "Board Vice Head", ar: "نائب رئيس مجلس الإدارة" },
  COMMITTEE_HEAD: { en: "Committee Head", ar: "رئيس لجنة" },
  COMMITTEE_VICE_HEAD: { en: "Committee Vice Head", ar: "نائب رئيس لجنة" },
  COMMITTEE_MEMBER: { en: "Committee Member", ar: "عضو لجنة" },
};

export function formatDisplayRoleLabel(
  systemRole: string | null | undefined,
  functionalRole: string | null | undefined,
  locale: Locale,
): string {
  if (systemRole === "SUPER_ADMIN") {
    return locale === "ar" ? "مدير النظام الأعلى" : "Super Admin";
  }
  if (!functionalRole) {
    return locale === "ar" ? "طالب" : "Student";
  }
  const entry = FUNCTIONAL_ROLE_LABELS[functionalRole];
  if (!entry) return functionalRole.replace(/_/g, " ");
  return locale === "ar" ? entry.ar : entry.en;
}

export function formatFunctionalRoleLabel(
  functionalRole: string | null | undefined,
  locale: Locale,
): string {
  return formatDisplayRoleLabel("STUDENT", functionalRole, locale);
}

export function SidebarUserCard({
  locale,
  displayName,
  avatarFileId,
  systemRole,
  functionalRole,
  committeeName,
  onNavigate,
}: {
  locale: Locale;
  displayName: string;
  avatarFileId?: string | null | undefined;
  systemRole?: string | null | undefined;
  functionalRole?: string | null | undefined;
  committeeName?: string | null | undefined;
  onNavigate?: (() => void) | undefined;
}) {
  const isSuperAdmin = systemRole === "SUPER_ADMIN";
  const roleLabel = formatDisplayRoleLabel(systemRole, functionalRole, locale);

  return (
    <div className="border-brand-accent/25 border-t p-3">
      <Link
        href={`/${locale}/profile`}
        onClick={() => onNavigate?.()}
        className="bg-brand-secondary/60 hover:bg-brand-secondary flex items-center gap-2.5 rounded-lg p-2.5 text-start transition-colors"
      >
        <Avatar
          {...(avatarFileId ? { src: `/api/files/${avatarFileId}` } : {})}
          alt={displayName}
          fallback={displayName.slice(0, 2).toUpperCase()}
          size="sm"
          className="border-brand-accent/40 shrink-0"
        />
        <div className="min-w-0 flex-1">
          <p className="text-text-inverse truncate text-sm font-semibold">{displayName}</p>
          <p className="text-brand-accent truncate text-[11px] font-medium">{roleLabel}</p>
          {!isSuperAdmin && committeeName ? (
            <p className="text-text-inverse/70 truncate text-[11px]">{committeeName}</p>
          ) : null}
        </div>
      </Link>
    </div>
  );
}

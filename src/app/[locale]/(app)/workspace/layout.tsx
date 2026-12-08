import { notFound, redirect } from "next/navigation";
import { type ReactNode } from "react";
import { WorkspaceShell } from "@/components/layouts/workspace-shell";
import { getAuthCopy } from "@/content/auth/copy";
import { isSupportedLocale } from "@/i18n";
import { getCurrentAuthContext } from "@/modules/auth-server";
import { hasPermission, PERMISSIONS } from "@/modules/rbac";

export const dynamic = "force-dynamic";

interface WorkspaceLayoutProps {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}

export default async function WorkspaceLayout({ children, params }: WorkspaceLayoutProps) {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) {
    notFound();
  }

  const authCtx = await getCurrentAuthContext();
  if (!authCtx) {
    redirect(`/${locale}/login?next=/${locale}/workspace`);
  }
  if (authCtx.mustChangePassword) {
    redirect(`/${locale}/settings/security?forced=1`);
  }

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

  const copy = getAuthCopy(locale);

  return (
    <WorkspaceShell
      locale={locale}
      copy={copy}
      user={{
        displayName: authCtx.displayName,
        username: authCtx.username,
        avatarFileId: authCtx.avatarFileId,
        systemRole: authCtx.systemRole,
        functionalRole: authCtx.functionalRole,
        committeeName:
          locale === "ar"
            ? (authCtx.activeCommitteeNameAr ?? authCtx.activeCommitteeNameEn ?? null)
            : (authCtx.activeCommitteeNameEn ?? null),
        roles: [authCtx.systemRole, ...(authCtx.functionalRole ? [authCtx.functionalRole] : [])],
      }}
      access={{
        canViewOwnTasks,
        canViewOwnPoints,
        canViewOwnCompetitions,
        canAccessAdmin,
      }}
    >
      {children}
    </WorkspaceShell>
  );
}

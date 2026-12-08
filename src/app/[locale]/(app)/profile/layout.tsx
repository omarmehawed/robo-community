import { notFound, redirect } from "next/navigation";
import { type ReactNode } from "react";
import { WorkspaceShell } from "@/components/layouts/workspace-shell";
import { ProfileHeaderCard } from "@/components/shared";
import { getAuthCopy } from "@/content/auth/copy";
import { isSupportedLocale } from "@/i18n";
import { getOwnAccountSettings } from "@/modules/account-server";
import { getCurrentAuthContext } from "@/modules/auth-server";
import { hasPermission, PERMISSIONS } from "@/modules/rbac";

export const dynamic = "force-dynamic";

export default async function ProfileLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) notFound();

  const authCtx = await getCurrentAuthContext();
  if (!authCtx) redirect(`/${locale}/login?next=/${locale}/profile`);
  if (authCtx.mustChangePassword) redirect(`/${locale}/settings/security?forced=1`);

  const data = await getOwnAccountSettings(authCtx);
  const committeeName =
    locale === "ar"
      ? (data.profile.committeeNameAr ?? data.profile.committeeNameEn)
      : data.profile.committeeNameEn;

  return (
    <WorkspaceShell
      locale={locale}
      copy={getAuthCopy(locale)}
      user={{
        displayName: data.profile.displayName,
        username: data.profile.username,
        avatarFileId: data.profile.avatarFileId,
        systemRole: data.profile.systemRole,
        functionalRole: data.profile.functionalRole,
        committeeName,
        roles: [authCtx.systemRole, ...(authCtx.functionalRole ? [authCtx.functionalRole] : [])],
      }}
      access={{
        canViewOwnTasks: hasPermission(authCtx, PERMISSIONS.TASKS_VIEW, {
          ownerUserId: authCtx.userId,
        }),
        canViewOwnPoints: hasPermission(authCtx, PERMISSIONS.POINTS_VIEW, {
          ownerUserId: authCtx.userId,
        }),
        canViewOwnCompetitions: hasPermission(authCtx, PERMISSIONS.COMPETITIONS_VIEW, {
          ownerUserId: authCtx.userId,
        }),
        canAccessAdmin: hasPermission(authCtx, PERMISSIONS.ADMIN_DASHBOARD_VIEW),
      }}
    >
      <div className="mx-auto flex max-w-5xl flex-col gap-6">
        <ProfileHeaderCard
          locale={locale}
          displayName={data.profile.displayName}
          username={data.profile.username}
          email={data.profile.email}
          avatarFileId={data.profile.avatarFileId}
          systemRole={data.profile.systemRole}
          functionalRole={data.profile.functionalRole}
          committeeName={committeeName}
        />
        {children}
      </div>
    </WorkspaceShell>
  );
}

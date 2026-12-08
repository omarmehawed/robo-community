import { ShieldAlert } from "lucide-react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { type ReactNode } from "react";
import { AdminShell } from "@/components/admin/admin-shell";
import { Container } from "@/components/layouts";
import { Button, Card, CardContent } from "@/components/ui";
import { getAdminCopy } from "@/content/admin/copy";
import { getAuthCopy } from "@/content/auth/copy";
import { isSupportedLocale } from "@/i18n";
import { getCurrentAuthContext } from "@/modules/auth-server";
import { hasPermission, PERMISSIONS } from "@/modules/rbac";

export const dynamic = "force-dynamic";

interface AdminLayoutProps {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}

export default async function AdminLayout({ children, params }: AdminLayoutProps) {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) {
    notFound();
  }

  const authCtx = await getCurrentAuthContext();
  if (!authCtx) {
    redirect(`/${locale}/login?next=/${locale}/admin`);
  }
  if (authCtx.mustChangePassword) {
    redirect(`/${locale}/settings/security?forced=1`);
  }

  if (!hasPermission(authCtx, PERMISSIONS.ADMIN_DASHBOARD_VIEW)) {
    const authCopy = getAuthCopy(locale);
    return (
      <section className="bg-surface-secondary py-16">
        <Container size="narrow">
          <Card className="border-danger/30 overflow-hidden p-8 text-center">
            <CardContent className="flex flex-col items-center gap-4 p-0">
              <span className="bg-danger/10 text-danger flex h-12 w-12 items-center justify-center rounded-full">
                <ShieldAlert className="h-6 w-6" aria-hidden="true" />
              </span>
              <h1 className="type-h2 text-brand-primary">{authCopy.adminGate.deniedTitle}</h1>
              <p className="type-body-md text-muted-foreground max-w-md">
                {authCopy.adminGate.deniedDescription}
              </p>
              <Button asChild variant="outline" className="mt-2">
                <Link href={`/${locale}/workspace`}>{authCopy.adminGate.workspaceCta}</Link>
              </Button>
            </CardContent>
          </Card>
        </Container>
      </section>
    );
  }

  const copy = getAdminCopy(locale);

  return (
    <AdminShell
      locale={locale}
      copy={copy}
      user={{
        displayName: authCtx.displayName,
        username: authCtx.username,
        avatarFileId: authCtx.avatarFileId,
        functionalRole: authCtx.functionalRole,
        committeeName:
          locale === "ar"
            ? (authCtx.activeCommitteeNameAr ?? authCtx.activeCommitteeNameEn ?? null)
            : (authCtx.activeCommitteeNameEn ?? null),
        systemRole: authCtx.systemRole,
        roles: [authCtx.systemRole, ...(authCtx.functionalRole ? [authCtx.functionalRole] : [])],
        permissions: authCtx.permissions,
      }}
    >
      {children}
    </AdminShell>
  );
}

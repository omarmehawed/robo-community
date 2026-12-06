import { Lock, LogOut, ShieldAlert, ShieldCheck } from "lucide-react";
import { type Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Container } from "@/components/layouts";
import { PublicPageHero } from "@/components/public";
import { Alert, Badge, Button, Card, CardContent, CardHeader, CardTitle } from "@/components/ui";
import { getAuthCopy } from "@/content/auth/copy";
import { isSupportedLocale } from "@/i18n";
import { logoutAction } from "@/modules/auth";
import { getCurrentAuthContext } from "@/modules/auth-server";
import { hasPermission, PERMISSIONS } from "@/modules/rbac";

export const dynamic = "force-dynamic";

interface AdminGatePageProps {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: AdminGatePageProps): Promise<Metadata> {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) return {};
  const copy = getAuthCopy(locale);
  return {
    title: copy.adminGate.title,
    robots: { index: false, follow: false },
  };
}

export default async function AdminAccessGatePage({ params }: AdminGatePageProps) {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) {
    notFound();
  }

  const authCtx = await getCurrentAuthContext();
  if (!authCtx) {
    redirect(`/${locale}/login?next=/${locale}/admin`);
  }

  const copy = getAuthCopy(locale);
  const authorized = hasPermission(authCtx, PERMISSIONS.ADMIN_DASHBOARD_VIEW);

  if (!authorized) {
    return (
      <section className="bg-surface-secondary py-16">
        <Container size="narrow">
          <Card className="border-danger/30 overflow-hidden p-8 text-center">
            <CardContent className="flex flex-col items-center gap-4 p-0">
              <span className="bg-danger/10 text-danger flex h-12 w-12 items-center justify-center rounded-full">
                <ShieldAlert className="h-6 w-6" aria-hidden="true" />
              </span>
              <h1 className="type-h2 text-brand-primary">{copy.adminGate.deniedTitle}</h1>
              <p className="type-body-md text-muted-foreground max-w-md">
                {copy.adminGate.deniedDescription}
              </p>
              <Button asChild variant="outline" className="mt-2">
                <Link href={`/${locale}/workspace`}>{copy.adminGate.workspaceCta}</Link>
              </Button>
            </CardContent>
          </Card>
        </Container>
      </section>
    );
  }

  return (
    <div className="flex flex-col">
      <PublicPageHero
        overline={copy.adminGate.overline}
        title={copy.adminGate.title}
        description={copy.adminGate.description}
        actions={
          <>
            <Badge variant="accent">
              <Lock className="me-1 h-3 w-3" aria-hidden="true" />
              {copy.adminGate.authorizedBadge}
            </Badge>
            <Button
              asChild
              variant="primary"
              leadingIcon={<ShieldCheck className="h-4 w-4" aria-hidden="true" />}
            >
              <Link href={`/${locale}/account/security`}>{copy.adminGate.securityCta}</Link>
            </Button>
          </>
        }
      />

      <section className="bg-surface-secondary py-14 sm:py-16">
        <Container size="dashboard" className="flex flex-col gap-6">
          <Alert variant="info">{copy.adminGate.phaseNotice}</Alert>

          <Card>
            <CardHeader>
              <CardTitle>
                {authCtx.displayName}{" "}
                <span className="type-mono text-muted-foreground text-xs">
                  (@{authCtx.username})
                </span>
              </CardTitle>
            </CardHeader>
            <CardContent className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap gap-2">
                {authCtx.roles.map((role) => (
                  <Badge key={role} variant="primary">
                    {role}
                  </Badge>
                ))}
              </div>
              <form action={logoutAction}>
                <input type="hidden" name="locale" value={locale} />
                <Button
                  type="submit"
                  variant="outline"
                  size="sm"
                  leadingIcon={<LogOut className="h-4 w-4" aria-hidden="true" />}
                >
                  {copy.common.signOut}
                </Button>
              </form>
            </CardContent>
          </Card>
        </Container>
      </section>
    </div>
  );
}

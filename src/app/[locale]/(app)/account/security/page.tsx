import { LogOut, Shield } from "lucide-react";
import { type Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Container, Grid } from "@/components/layouts";
import { PublicPageHero } from "@/components/public";
import { Badge, Button, Card, CardContent, CardHeader, CardTitle } from "@/components/ui";
import { getAuthCopy } from "@/content/auth/copy";
import { formatDate, isSupportedLocale } from "@/i18n";
import { logoutAction } from "@/modules/auth";
import { getCurrentAuthContext } from "@/modules/auth-server";
import { hasPermission, PERMISSIONS } from "@/modules/rbac";
import { ChangePasswordForm } from "./_components/change-password-form";

export const dynamic = "force-dynamic";

interface SecurityPageProps {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: SecurityPageProps): Promise<Metadata> {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) return {};
  const copy = getAuthCopy(locale);
  return {
    title: copy.security.title,
    robots: { index: false, follow: false },
  };
}

export default async function AccountSecurityPage({ params }: SecurityPageProps) {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) {
    notFound();
  }

  const authCtx = await getCurrentAuthContext();
  if (!authCtx) {
    redirect(`/${locale}/login?next=/${locale}/account/security`);
  }

  const copy = getAuthCopy(locale);
  const canAccessAdmin = hasPermission(authCtx, PERMISSIONS.ADMIN_DASHBOARD_VIEW);

  return (
    <div className="flex flex-col">
      <PublicPageHero
        overline={copy.security.overline}
        title={copy.security.title}
        description={copy.security.description}
        actions={
          <>
            <Button asChild variant="primary">
              <Link href={`/${locale}/workspace`}>{copy.security.goToWorkspace}</Link>
            </Button>
            {canAccessAdmin ? (
              <Link
                href={`/${locale}/admin`}
                className="border-brand-accent/50 bg-brand-secondary/80 text-text-inverse hover:border-brand-accent hover:bg-brand-secondary inline-flex h-10 items-center justify-center rounded-md border px-4 text-sm font-medium transition-colors"
              >
                {copy.security.goToAdmin}
              </Link>
            ) : null}
          </>
        }
      />

      <section className="bg-surface-secondary py-14 sm:py-16">
        <Container size="dashboard">
          <Grid cols="detail-aside" gap="large">
            <Card className="overflow-hidden">
              <div aria-hidden="true" className="bg-brand-accent h-1 w-full" />
              <CardHeader>
                <CardTitle>{copy.security.title}</CardTitle>
              </CardHeader>
              <CardContent>
                <ChangePasswordForm locale={locale} copy={copy} />
              </CardContent>
            </Card>

            <Card className="h-fit overflow-hidden">
              <div aria-hidden="true" className="bg-brand-primary h-1 w-full" />
              <CardHeader>
                <div className="flex items-center gap-2">
                  <Shield className="text-accent-text h-4.5 w-4.5" aria-hidden="true" />
                  <CardTitle>{copy.security.sessionInfoTitle}</CardTitle>
                </div>
              </CardHeader>
              <CardContent className="flex flex-col gap-4 text-sm">
                <div>
                  <p className="type-caption text-muted-foreground">{copy.security.signedInAs}</p>
                  <p className="text-brand-primary font-semibold">
                    {authCtx.displayName}{" "}
                    <span className="type-mono text-muted-foreground text-xs">
                      (@{authCtx.username})
                    </span>
                  </p>
                </div>

                <div>
                  <p className="type-caption text-muted-foreground">
                    {copy.security.assignedRoles}
                  </p>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {[
                      authCtx.systemRole,
                      ...(authCtx.functionalRole ? [authCtx.functionalRole] : []),
                    ].map((role) => (
                      <Badge key={role} variant="accent">
                        {role}
                      </Badge>
                    ))}
                  </div>
                </div>

                <div>
                  <p className="type-caption text-muted-foreground">
                    {copy.security.activeSessionExpires}
                  </p>
                  <p className="text-brand-secondary font-medium">
                    {formatDate(authCtx.expiresAt.toISOString(), locale)}
                  </p>
                </div>

                <form action={logoutAction} className="border-border border-t pt-4">
                  <input type="hidden" name="locale" value={locale} />
                  <Button
                    type="submit"
                    variant="outline"
                    size="sm"
                    leadingIcon={<LogOut className="h-4 w-4" aria-hidden="true" />}
                    className="w-full"
                  >
                    {copy.common.signOut}
                  </Button>
                </form>
              </CardContent>
            </Card>
          </Grid>
        </Container>
      </section>
    </div>
  );
}

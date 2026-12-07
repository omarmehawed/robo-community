import { ShieldAlert } from "lucide-react";
import { type Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { PageHeader } from "@/components/shared";
import { Alert, Card, CardContent, CardHeader, CardTitle } from "@/components/ui";
import { getAdminCopy } from "@/content/admin/copy";
import { isSupportedLocale } from "@/i18n";
import { getSystemSettings } from "@/modules/admin-server";
import { getCurrentAuthContext } from "@/modules/auth-server";
import { hasPermission, PERMISSIONS } from "@/modules/rbac";
import { SettingsForm } from "./_components/settings-form";

export const dynamic = "force-dynamic";

interface AdminSettingsPageProps {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: AdminSettingsPageProps): Promise<Metadata> {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) return {};
  const copy = getAdminCopy(locale);
  return {
    title: `${copy.settings.title} — ${copy.brandTitle}`,
    robots: { index: false, follow: false },
  };
}

export default async function AdminSettingsPage({ params }: AdminSettingsPageProps) {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) notFound();

  const authCtx = await getCurrentAuthContext();
  if (!authCtx) redirect(`/${locale}/login?next=/${locale}/admin/settings`);

  const copy = getAdminCopy(locale);

  if (!hasPermission(authCtx, PERMISSIONS.SYSTEM_SETTINGS_VIEW)) {
    return (
      <div className="mx-auto max-w-4xl">
        <Alert variant="danger">
          <ShieldAlert className="me-2 inline h-4 w-4" aria-hidden="true" />
          You do not have permission to view system settings.
        </Alert>
      </div>
    );
  }

  const values = await getSystemSettings(authCtx);
  const canManage = hasPermission(authCtx, PERMISSIONS.SYSTEM_SETTINGS_MANAGE);

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      <PageHeader title={copy.settings.title} description={copy.settings.subtitle} />

      <SettingsForm
        locale={locale}
        copy={copy.settings}
        canManage={canManage}
        initialValues={values}
      />

      {/* Read-only System Baseline Info */}
      <Card>
        <CardHeader>
          <CardTitle>{copy.settings.systemInfoTitle}</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
          <div>
            <p className="type-caption text-muted-foreground">{copy.settings.passwordAlgoLabel}</p>
            <p className="type-mono text-brand-primary mt-1 text-xs font-semibold">
              {copy.settings.passwordAlgoValue}
            </p>
          </div>
          <div>
            <p className="type-caption text-muted-foreground">{copy.settings.brandPaletteLabel}</p>
            <p className="text-brand-primary mt-1 font-medium">{copy.settings.brandPaletteValue}</p>
          </div>
        </CardContent>
      </Card>

      {/* Explicitly marked Planned / Unavailable settings */}
      <Alert variant="info" title={copy.settings.plannedTitle}>
        {copy.settings.plannedDescription}
      </Alert>
    </div>
  );
}

import { type Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { AuthShell } from "@/components/auth/auth-shell";
import { getAuthCopy } from "@/content/auth/copy";
import { isSupportedLocale } from "@/i18n";
import { buildPublicMetadata } from "@/lib/seo/metadata";
import { getCurrentAuthContext } from "@/modules/auth-server";
import { hasPermission, PERMISSIONS } from "@/modules/rbac";
import { LoginForm } from "./_components/login-form";

interface LoginPageProps {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ next?: string; tg_error?: string }>;
}

export async function generateMetadata({ params }: LoginPageProps): Promise<Metadata> {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) return {};
  const copy = getAuthCopy(locale);

  return {
    ...buildPublicMetadata({
      locale,
      path: "/login",
      title: copy.login.title,
      description: copy.login.description,
    }),
    robots: { index: false, follow: false },
  };
}

export default async function LoginPage({ params, searchParams }: LoginPageProps) {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) {
    notFound();
  }

  const existing = await getCurrentAuthContext();
  if (existing) {
    redirect(
      hasPermission(existing, PERMISSIONS.ADMIN_DASHBOARD_VIEW)
        ? `/${locale}/admin`
        : `/${locale}/workspace`,
    );
  }

  const { next, tg_error } = await searchParams;
  const copy = getAuthCopy(locale);

  return (
    <AuthShell
      locale={locale}
      overline={copy.login.overline}
      title={copy.login.title}
      description={copy.login.description}
      backLabel={copy.common.backToHome}
      footer={<p className="type-caption text-muted-foreground">{copy.login.noPublicSignupNote}</p>}
    >
      <LoginForm
        locale={locale}
        copy={copy}
        {...(typeof next === "string" && next.startsWith(`/${locale}/`) ? { nextPath: next } : {})}
        {...(typeof tg_error === "string" && tg_error.trim()
          ? { telegramError: tg_error.trim() }
          : {})}
      />
    </AuthShell>
  );
}

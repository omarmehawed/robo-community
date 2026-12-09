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
  searchParams: Promise<{
    next?: string;
    tg_error?: string;
    tg_poll?: string;
    tg_code?: string;
    tg_bot?: string;
  }>;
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

  const { next, tg_error, tg_poll, tg_code, tg_bot } = await searchParams;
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
        {...(typeof tg_poll === "string" &&
        typeof tg_code === "string" &&
        typeof tg_bot === "string" &&
        tg_poll.trim() &&
        tg_code.trim() &&
        tg_bot.trim()
          ? {
              tgPoll: tg_poll.trim(),
              tgCode: tg_code.trim(),
              tgBot: tg_bot.trim(),
            }
          : {})}
      />
    </AuthShell>
  );
}

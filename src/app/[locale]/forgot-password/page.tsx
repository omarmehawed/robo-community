import { type Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AuthShell } from "@/components/auth/auth-shell";
import { getAuthCopy } from "@/content/auth/copy";
import { isSupportedLocale } from "@/i18n";
import { buildPublicMetadata } from "@/lib/seo/metadata";
import { ForgotPasswordForm } from "./_components/forgot-password-form";

interface ForgotPasswordPageProps {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: ForgotPasswordPageProps): Promise<Metadata> {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) return {};
  const copy = getAuthCopy(locale);

  return {
    ...buildPublicMetadata({
      locale,
      path: "/forgot-password",
      title: copy.forgotPassword.title,
      description: copy.forgotPassword.description,
    }),
    robots: { index: false, follow: false },
  };
}

export default async function ForgotPasswordPage({ params }: ForgotPasswordPageProps) {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) {
    notFound();
  }

  const copy = getAuthCopy(locale);

  return (
    <AuthShell
      locale={locale}
      overline={copy.forgotPassword.overline}
      title={copy.forgotPassword.title}
      description={copy.forgotPassword.description}
      backLabel={copy.common.backToHome}
      footer={
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
          <Link href={`/${locale}/login`} className="text-accent-text font-medium hover:underline">
            {copy.common.goToLogin}
          </Link>
          <Link
            href={`/${locale}/reset-password`}
            className="text-brand-secondary hover:text-accent-text font-medium hover:underline"
          >
            {copy.forgotPassword.haveTokenLink}
          </Link>
        </div>
      }
    >
      <ForgotPasswordForm locale={locale} copy={copy} />
    </AuthShell>
  );
}

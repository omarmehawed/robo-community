import { type Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AuthShell } from "@/components/auth/auth-shell";
import { getAuthCopy } from "@/content/auth/copy";
import { isSupportedLocale } from "@/i18n";
import { buildPublicMetadata } from "@/lib/seo/metadata";
import { ActivateForm } from "./_components/activate-form";

interface ActivatePageProps {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ token?: string }>;
}

export async function generateMetadata({ params }: ActivatePageProps): Promise<Metadata> {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) return {};
  const copy = getAuthCopy(locale);

  return {
    ...buildPublicMetadata({
      locale,
      path: "/activate",
      title: copy.activate.title,
      description: copy.activate.description,
    }),
    robots: { index: false, follow: false },
  };
}

export default async function ActivatePage({ params, searchParams }: ActivatePageProps) {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) {
    notFound();
  }

  const { token } = await searchParams;
  const copy = getAuthCopy(locale);

  return (
    <AuthShell
      locale={locale}
      overline={copy.activate.overline}
      title={copy.activate.title}
      description={copy.activate.description}
      backLabel={copy.common.backToHome}
      footer={
        <Link
          href={`/${locale}/login`}
          className="text-accent-text text-sm font-medium hover:underline"
        >
          {copy.common.goToLogin}
        </Link>
      }
    >
      <ActivateForm
        locale={locale}
        copy={copy}
        {...(typeof token === "string" ? { initialToken: token } : {})}
      />
    </AuthShell>
  );
}

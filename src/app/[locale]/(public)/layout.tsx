import { notFound } from "next/navigation";
import { type ReactNode } from "react";
import { PublicFooter, PublicHeader } from "@/components/public";
import { getPublicCopy } from "@/content/public";
import { isSupportedLocale } from "@/i18n";

interface PublicLayoutProps {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}

/**
 * Public Website Layout — renders the Public Website Header and Footer exclusively
 * for public-facing pages and pre-authentication entry screens.
 */
export default async function PublicWebsiteLayout({ children, params }: PublicLayoutProps) {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) {
    notFound();
  }

  const copy = getPublicCopy(locale);
  const copyrightYear = new Date().getUTCFullYear();

  return (
    <>
      <PublicHeader locale={locale} copy={copy} />
      <main id="main-content" className="flex-1">
        {children}
      </main>
      <PublicFooter locale={locale} copy={copy} copyrightYear={copyrightYear} />
    </>
  );
}

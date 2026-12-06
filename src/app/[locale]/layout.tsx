import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { type ReactNode } from "react";
import { JsonLd, PublicFooter, PublicHeader, PublicProviders } from "@/components/public";
import { siteConfig } from "@/config/site";
import { getPublicCopy } from "@/content/public";
import { getTextDirection, isSupportedLocale, SUPPORTED_LOCALES } from "@/i18n";
import { getBaseUrl } from "@/lib/seo/metadata";
import { fontVariables } from "@/styles/fonts";
import "../globals.css";

export const dynamicParams = false;

export function generateStaticParams() {
  return SUPPORTED_LOCALES.map((locale) => ({ locale }));
}

export const metadata: Metadata = {
  title: {
    default: siteConfig.name,
    template: `%s | ${siteConfig.shortName}`,
  },
  description: siteConfig.description,
  icons: {
    icon: "/images/brand/robo-logo.jpg",
    apple: "/images/brand/robo-logo.jpg",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#09264A",
};

interface LocaleLayoutProps {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}

export default async function LocaleRootLayout({ children, params }: LocaleLayoutProps) {
  const { locale } = await params;

  if (!isSupportedLocale(locale)) {
    notFound();
  }

  const dir = getTextDirection(locale);
  const copy = getPublicCopy(locale);
  const copyrightYear = new Date().getUTCFullYear();
  const baseUrl = getBaseUrl().replace(/\/$/, "");

  const organizationSchema = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: siteConfig.name,
    alternateName: siteConfig.shortName,
    url: `${baseUrl}/${locale}`,
    description: copy.brand.footerDescription,
  };

  const websiteSchema = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: siteConfig.name,
    url: `${baseUrl}/${locale}`,
    inLanguage: locale,
  };

  return (
    <html lang={locale} dir={dir} className={fontVariables}>
      <body className="bg-background text-foreground flex min-h-dvh flex-col font-sans antialiased">
        <JsonLd data={organizationSchema} />
        <JsonLd data={websiteSchema} />
        <PublicProviders dir={dir}>
          <PublicHeader locale={locale} copy={copy} />
          <main id="main-content" className="flex-1">
            {children}
          </main>
          <PublicFooter locale={locale} copy={copy} copyrightYear={copyrightYear} />
        </PublicProviders>
      </body>
    </html>
  );
}

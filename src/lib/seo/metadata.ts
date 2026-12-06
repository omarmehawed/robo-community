import { type Metadata } from "next";
import { siteConfig } from "@/config/site";
import { type Locale } from "@/i18n";

export function getBaseUrl(): string {
  return process.env.NEXT_PUBLIC_APP_URL ?? process.env.APP_URL ?? "http://localhost:3000";
}

export interface BuildPublicMetadataInput {
  locale: Locale;
  path: string; // e.g. "" for home, "/about", "/committees/core-tech"
  title: string;
  description: string;
  noIndex?: boolean;
}

export function buildPublicMetadata({
  locale,
  path,
  title,
  description,
  noIndex = false,
}: BuildPublicMetadataInput): Metadata {
  const baseUrl = getBaseUrl().replace(/\/$/, "");
  const cleanPath = path === "/" ? "" : path;
  const canonicalUrl = `${baseUrl}/${locale}${cleanPath}`;
  const enUrl = `${baseUrl}/en${cleanPath}`;
  const arUrl = `${baseUrl}/ar${cleanPath}`;

  return {
    title,
    description,
    alternates: {
      canonical: canonicalUrl,
      languages: {
        en: enUrl,
        ar: arUrl,
        "x-default": enUrl,
      },
    },
    openGraph: {
      type: "website",
      locale: locale === "ar" ? "ar_EG" : "en_US",
      alternateLocale: locale === "ar" ? ["en_US"] : ["ar_EG"],
      url: canonicalUrl,
      siteName: siteConfig.name,
      title,
      description,
    },
    twitter: {
      card: "summary",
      title,
      description,
    },
    ...(noIndex ? { robots: { index: false, follow: false } } : {}),
  };
}

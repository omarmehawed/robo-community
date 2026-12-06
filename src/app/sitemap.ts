import { type MetadataRoute } from "next";
import { COMMITTEES, getPublishedCompetitions, getPublishedEvents } from "@/content/public";
import { SUPPORTED_LOCALES } from "@/i18n";
import { getBaseUrl } from "@/lib/seo/metadata";

const STATIC_PUBLIC_PATHS = [
  "",
  "/about",
  "/committees",
  "/activities",
  "/events",
  "/competitions",
  "/achievements",
  "/leadership",
  "/partners",
  "/join",
  "/contact",
  "/privacy",
  "/terms",
  "/projects",
  "/learning",
] as const;

/**
 * Generates sitemap.xml for valid public bilingual routes.
 * Excludes `/design-system`, `/api/*`, and unpublished draft records.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = getBaseUrl().replace(/\/$/, "");
  const entries: MetadataRoute.Sitemap = [];

  const dynamicPaths = [
    ...COMMITTEES.map((c) => `/committees/${c.slug}`),
    ...getPublishedEvents("all").map((e) => `/events/${e.slug}`),
    ...getPublishedCompetitions("all").map((c) => `/competitions/${c.slug}`),
  ];

  const allPaths = [...STATIC_PUBLIC_PATHS, ...dynamicPaths];

  for (const path of allPaths) {
    const languages: Record<string, string> = {};
    for (const loc of SUPPORTED_LOCALES) {
      languages[loc] = `${baseUrl}/${loc}${path}`;
    }

    for (const locale of SUPPORTED_LOCALES) {
      entries.push({
        url: `${baseUrl}/${locale}${path}`,
        alternates: { languages },
      });
    }
  }

  return entries;
}

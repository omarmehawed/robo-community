import { DEFAULT_LOCALE, isSupportedLocale, type Locale } from "./config";

/**
 * Rewrites a localized pathname to the target locale while preserving the exact
 * sub-path and optional query parameters.
 *
 * Examples:
 *  - buildLocalizedPath("ar", "/en/committees") => "/ar/committees"
 *  - buildLocalizedPath("en", "/ar/events/summit", "filter=upcoming") => "/en/events/summit?filter=upcoming"
 *  - buildLocalizedPath("ar", "/") => "/ar"
 */
export function buildLocalizedPath(
  targetLocale: Locale,
  currentPathname: string,
  searchQuery?: string,
  options?: { fallbackParentOnMissingTranslation?: boolean; hasTranslation?: boolean },
): string {
  const normalizedPath = currentPathname.startsWith("/") ? currentPathname : `/${currentPathname}`;

  const segments = normalizedPath.split("/").filter(Boolean);
  const firstSegment = segments[0];

  let restSegments: string[];
  if (firstSegment && isSupportedLocale(firstSegment)) {
    restSegments = segments.slice(1);
  } else {
    restSegments = segments;
  }

  // Documented fallback: if a dynamic record lacks a translation in the target locale,
  // fall back to its parent collection route rather than resetting to homepage or breaking the URL.
  if (
    options?.hasTranslation === false &&
    options.fallbackParentOnMissingTranslation &&
    restSegments.length > 1
  ) {
    restSegments = restSegments.slice(0, -1);
  }

  const basePath =
    restSegments.length > 0 ? `/${targetLocale}/${restSegments.join("/")}` : `/${targetLocale}`;

  if (searchQuery && searchQuery.trim().length > 0) {
    const cleanQuery = searchQuery.startsWith("?") ? searchQuery.slice(1) : searchQuery;
    return `${basePath}?${cleanQuery}`;
  }

  return basePath;
}

export function extractLocaleFromPathname(pathname: string): Locale {
  const first = pathname.split("/").filter(Boolean)[0];
  return first && isSupportedLocale(first) ? first : DEFAULT_LOCALE;
}

export function stripLocalePrefix(pathname: string): string {
  const segments = pathname.split("/").filter(Boolean);
  const first = segments[0];
  const rest = first && isSupportedLocale(first) ? segments.slice(1) : segments;
  return rest.length > 0 ? `/${rest.join("/")}` : "/";
}

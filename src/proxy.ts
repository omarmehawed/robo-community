import { NextResponse, type NextRequest } from "next/server";
import { DEFAULT_LOCALE, isSupportedLocale } from "@/i18n/config";

const PASSTHROUGH_PREFIXES = [
  "/api",
  "/_next",
  "/images",
  "/icons",
  "/assets",
  "/robots.txt",
  "/sitemap.xml",
  "/favicon.ico",
];

/**
 * Next.js 16 request proxy:
 * 1. Attaches correlation `x-request-id` header.
 * 2. Redirects root `/` -> `/en` using 307 Temporary Redirect.
 * 3. Blocks `/design-system` with a true HTTP 404 in production.
 * 4. Rewrites invalid/unprefixed paths to localized 404 with true HTTP 404.
 */
export function proxy(request: NextRequest): NextResponse {
  const requestHeaders = new Headers(request.headers);
  const requestId = requestHeaders.get("x-request-id") ?? crypto.randomUUID();
  requestHeaders.set("x-request-id", requestId);

  const { pathname } = request.nextUrl;

  // 1. Root `/` redirects predictably to default English locale (307 Temporary Redirect)
  if (pathname === "/") {
    const redirectUrl = request.nextUrl.clone();
    redirectUrl.pathname = `/${DEFAULT_LOCALE}`;
    const response = NextResponse.redirect(redirectUrl, { status: 307 });
    response.headers.set("x-request-id", requestId);
    return response;
  }

  // 2. Internal dev-only showcase: HTTP 404 in production, allowed in dev
  if (pathname === "/design-system" || pathname.startsWith("/design-system/")) {
    if (process.env.NODE_ENV === "production") {
      const notFoundUrl = new URL(`/${DEFAULT_LOCALE}/__internal_not_found__`, request.url);
      const response = NextResponse.rewrite(notFoundUrl, { status: 404 });
      response.headers.set("x-request-id", requestId);
      return response;
    }

    const response = NextResponse.next({ request: { headers: requestHeaders } });
    response.headers.set("x-request-id", requestId);
    return response;
  }

  // 3. Static / API / SEO metadata files pass through untouched
  if (
    PASSTHROUGH_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`))
  ) {
    const response = NextResponse.next({ request: { headers: requestHeaders } });
    response.headers.set("x-request-id", requestId);
    return response;
  }

  // 4. Validate locale prefix (`/en/...` or `/ar/...`); invalid top-level paths return HTTP 404
  const firstSegment = pathname.split("/").filter(Boolean)[0];
  if (!firstSegment || !isSupportedLocale(firstSegment)) {
    const notFoundUrl = new URL(`/${DEFAULT_LOCALE}/__not_found__`, request.url);
    const response = NextResponse.rewrite(notFoundUrl, { status: 404 });
    response.headers.set("x-request-id", requestId);
    return response;
  }

  const response = NextResponse.next({
    request: {
      headers: requestHeaders,
    },
  });
  response.headers.set("x-request-id", requestId);
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};

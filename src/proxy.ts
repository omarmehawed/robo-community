import { NextResponse, type NextRequest } from "next/server";

/**
 * Next.js 16 request proxy.
 * Ensures every incoming request carries a correlation `x-request-id` header
 * for structured server logging and safe error reporting.
 */
export function proxy(request: NextRequest): NextResponse {
  const requestHeaders = new Headers(request.headers);
  const requestId = requestHeaders.get("x-request-id") ?? crypto.randomUUID();
  requestHeaders.set("x-request-id", requestId);

  // Enforce a true HTTP 404 status for the internal dev-only showcase in production.
  if (
    process.env.NODE_ENV === "production" &&
    (request.nextUrl.pathname === "/design-system" ||
      request.nextUrl.pathname.startsWith("/design-system/"))
  ) {
    const notFoundUrl = new URL("/__internal_not_found__", request.url);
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

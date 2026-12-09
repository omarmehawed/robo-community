import { type NextRequest, NextResponse } from "next/server";
import { startTelegramOidcLogin } from "@/modules/auth-server";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const rawLocale = searchParams.get("locale");
  const locale: "en" | "ar" = rawLocale === "ar" ? "ar" : "en";
  const nextPath = searchParams.get("next");

  const forwardedHost = request.headers.get("x-forwarded-host")?.split(",")[0]?.trim();
  const forwardedProto = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim() || "https";
  const requestOrigin = forwardedHost
    ? `${forwardedProto}://${forwardedHost}`
    : request.nextUrl.origin;

  const result = await startTelegramOidcLogin(locale, nextPath, requestOrigin);
  if (!result.ok) {
    return NextResponse.redirect(
      new URL(`/${locale}/login?tg_error=${encodeURIComponent(result.errorCode)}`, request.url),
    );
  }

  return NextResponse.redirect(new URL(result.authorizeUrl, request.url));
}

import { type NextRequest, NextResponse } from "next/server";
import { startTelegramOidcLogin } from "@/modules/auth-server";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const rawLocale = searchParams.get("locale");
  const locale: "en" | "ar" = rawLocale === "ar" ? "ar" : "en";
  const nextPath = searchParams.get("next");

  const result = await startTelegramOidcLogin(locale, nextPath);
  if (!result.ok) {
    return NextResponse.redirect(
      new URL(`/${locale}/login?tg_error=${encodeURIComponent(result.errorCode)}`, request.url),
    );
  }

  return NextResponse.redirect(new URL(result.authorizeUrl, request.url));
}

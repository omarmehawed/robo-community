import { type NextRequest, NextResponse } from "next/server";
import { completeTelegramOidcCallback } from "@/modules/auth-server";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get("code")?.trim() ?? "";
  const state = searchParams.get("state")?.trim() ?? "";

  if (!code || !state) {
    return NextResponse.redirect(
      new URL("/en/login?tg_error=TELEGRAM_OIDC_CANCELLED", request.url),
    );
  }

  const forwarded = request.headers.get("x-forwarded-for");
  const ipAddress = forwarded
    ? (forwarded.split(",")[0]?.trim() ?? null)
    : request.headers.get("x-real-ip");
  const userAgent = request.headers.get("user-agent");

  const result = await completeTelegramOidcCallback(code, state, { ipAddress, userAgent });
  if (!result.ok) {
    return NextResponse.redirect(
      new URL(
        `/${result.locale}/login?tg_error=${encodeURIComponent(result.errorCode)}`,
        request.url,
      ),
    );
  }

  return NextResponse.redirect(new URL(result.redirectTo, request.url));
}

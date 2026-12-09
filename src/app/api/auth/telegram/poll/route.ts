import { type NextRequest, NextResponse } from "next/server";
import { pollTelegramBotLogin } from "@/modules/auth-server";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const token = request.nextUrl.searchParams.get("token")?.trim() ?? "";
  if (!token) {
    return NextResponse.json(
      { status: "error", errorCode: "TELEGRAM_OIDC_INVALID_STATE" },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  const forwarded = request.headers.get("x-forwarded-for");
  const ipAddress = forwarded
    ? (forwarded.split(",")[0]?.trim() ?? null)
    : request.headers.get("x-real-ip");
  const userAgent = request.headers.get("user-agent");

  const result = await pollTelegramBotLogin(token, { ipAddress, userAgent });
  return NextResponse.json(result, {
    status: 200,
    headers: { "Cache-Control": "no-store" },
  });
}

import { randomUUID } from "node:crypto";
import { type NextRequest, NextResponse } from "next/server";
import { logger } from "@/lib/logging";
import { completeTelegramOidcCallback } from "@/modules/auth-server";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const correlationId = randomUUID();

  try {
    const { searchParams } = new URL(request.url);
    const code = searchParams.get("code")?.trim() ?? "";
    const state = searchParams.get("state")?.trim() ?? "";

    if (!code || !state) {
      logger.info("Telegram OIDC callback missing code or state", {
        correlationId,
        stage: "oidc_callback_received",
      });
      return NextResponse.redirect(
        new URL("/en/login?tg_error=TELEGRAM_OIDC_CANCELLED", request.url),
      );
    }

    const forwarded = request.headers.get("x-forwarded-for");
    const ipAddress = forwarded
      ? (forwarded.split(",")[0]?.trim() ?? null)
      : request.headers.get("x-real-ip");
    const userAgent = request.headers.get("user-agent");

    const result = await completeTelegramOidcCallback(
      code,
      state,
      { ipAddress, userAgent },
      correlationId,
    );

    if (!result.ok) {
      return NextResponse.redirect(
        new URL(
          `/${result.locale}/login?tg_error=${encodeURIComponent(result.errorCode)}`,
          request.url,
        ),
      );
    }

    logger.info("Telegram OIDC stage", {
      correlationId,
      stage: "final_redirect",
      redirectTo: result.redirectTo,
    });
    return NextResponse.redirect(new URL(result.redirectTo, request.url));
  } catch (error) {
    logger.error("Telegram OIDC callback route exception", {
      correlationId,
      stage: "final_redirect",
      errorType: error instanceof Error ? error.name : "UnknownError",
      safeMessage:
        error instanceof Error ? error.message.slice(0, 160) : "Unexpected callback exception",
    });
    return NextResponse.redirect(new URL("/en/login?tg_error=TELEGRAM_OIDC_FAILED", request.url));
  }
}

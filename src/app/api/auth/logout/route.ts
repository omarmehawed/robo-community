import { NextResponse, type NextRequest } from "next/server";
import { recordAuditEvent } from "@/modules/audit";
import { logoutCurrentSession } from "@/modules/auth-server";

export async function POST(request: NextRequest): Promise<NextResponse> {
  // Explicit Origin/Host CSRF verification for state-changing Route Handler
  const origin = request.headers.get("origin");
  const host = request.headers.get("host");
  if (origin && host) {
    try {
      const originHost = new URL(origin).host;
      if (originHost !== host) {
        return NextResponse.json(
          { ok: false, error: { code: "AUTHORIZATION_ERROR", message: "Invalid request origin." } },
          { status: 403, headers: { "Cache-Control": "no-store" } },
        );
      }
    } catch {
      return NextResponse.json(
        { ok: false, error: { code: "AUTHORIZATION_ERROR", message: "Invalid request origin." } },
        { status: 403, headers: { "Cache-Control": "no-store" } },
      );
    }
  }

  const forwarded = request.headers.get("x-forwarded-for");
  const ipAddress = forwarded
    ? (forwarded.split(",")[0]?.trim() ?? null)
    : request.headers.get("x-real-ip");
  const userAgent = request.headers.get("user-agent");

  const { userId } = await logoutCurrentSession();
  if (userId) {
    await recordAuditEvent({
      actorUserId: userId,
      action: "AUTH_LOGOUT",
      targetType: "User",
      targetId: userId,
      result: "SUCCESS",
      ipAddress,
      userAgent,
    });
  }

  return NextResponse.json({ ok: true }, { status: 200, headers: { "Cache-Control": "no-store" } });
}

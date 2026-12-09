import { type NextRequest, NextResponse } from "next/server";
import { verifyTelegramWidgetPayloadAndLogin } from "@/modules/auth-server";

export const dynamic = "force-dynamic";

function parseTelegramAuthResult(raw: unknown): Record<string, unknown> | null {
  if (raw && typeof raw === "object" && !Array.isArray(raw)) {
    return raw as Record<string, unknown>;
  }
  if (typeof raw === "string" && raw.trim().length > 0) {
    try {
      const normalized = raw.trim().replace(/-/g, "+").replace(/_/g, "/");
      const json = Buffer.from(normalized, "base64").toString("utf8");
      const parsed = JSON.parse(json) as unknown;
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        return parsed as Record<string, unknown>;
      }
    } catch {
      return null;
    }
  }
  return null;
}

export async function POST(request: NextRequest) {
  let body: { tgAuthResult?: unknown; locale?: string; next?: string };
  try {
    body = (await request.json()) as { tgAuthResult?: unknown; locale?: string; next?: string };
  } catch {
    return NextResponse.json(
      { ok: false, errorCode: "TELEGRAM_OIDC_INVALID_TOKEN" },
      { status: 400 },
    );
  }

  const payload = parseTelegramAuthResult(body.tgAuthResult);
  if (!payload) {
    return NextResponse.json(
      { ok: false, errorCode: "TELEGRAM_OIDC_INVALID_TOKEN" },
      { status: 400 },
    );
  }

  const locale: "en" | "ar" = body.locale === "ar" ? "ar" : "en";
  const forwarded = request.headers.get("x-forwarded-for");
  const ipAddress = forwarded
    ? (forwarded.split(",")[0]?.trim() ?? null)
    : request.headers.get("x-real-ip");
  const userAgent = request.headers.get("user-agent");

  const result = await verifyTelegramWidgetPayloadAndLogin(payload, locale, body.next ?? null, {
    ipAddress,
    userAgent,
  });

  return NextResponse.json(result, {
    status: result.ok ? 200 : 400,
    headers: { "Cache-Control": "no-store" },
  });
}

import { NextResponse } from "next/server";
import { handleIncomingTelegramWebhook } from "@/modules/telegram-server";

/**
 * Official Telegram Bot API Webhook endpoint (`/api/webhooks/telegram`).
 * Verifies `X-Telegram-Bot-Api-Secret-Token` in constant time and deduplicates `update_id`.
 */
export async function POST(request: Request) {
  const secretHeader = request.headers.get("x-telegram-bot-api-secret-token");
  const payload = await request.json().catch(() => null);
  const result = await handleIncomingTelegramWebhook(secretHeader, payload);
  return NextResponse.json(
    { ok: result.ok },
    { status: result.status, headers: { "Cache-Control": "no-store" } },
  );
}

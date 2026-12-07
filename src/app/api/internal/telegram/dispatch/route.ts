import { NextResponse } from "next/server";
import { getServerEnv } from "@/config/env.server";
import { constantTimeTokenEqual } from "@/lib/crypto/secret-box";
import { processTelegramOutboxBatch } from "@/modules/telegram-server";

/**
 * Protected Vercel Cron / retry sweeper endpoint (`/api/internal/telegram/dispatch`).
 * Requires `Authorization: Bearer <CRON_SECRET>`. Never exposed as a public admin API.
 */
async function handleDispatch(request: Request) {
  const env = getServerEnv();
  if (!env.CRON_SECRET) {
    return NextResponse.json(
      { error: "CRON_SECRET is not configured." },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }

  const authHeader = request.headers.get("authorization") ?? "";
  const expected = `Bearer ${env.CRON_SECRET}`;
  if (!constantTimeTokenEqual(authHeader, expected)) {
    return NextResponse.json(
      { error: "Unauthorized." },
      { status: 401, headers: { "Cache-Control": "no-store" } },
    );
  }

  const summary = await processTelegramOutboxBatch(20);
  return NextResponse.json(
    { ok: true, ...summary },
    { status: 200, headers: { "Cache-Control": "no-store" } },
  );
}

export async function GET(request: Request) {
  return handleDispatch(request);
}

export async function POST(request: Request) {
  return handleDispatch(request);
}

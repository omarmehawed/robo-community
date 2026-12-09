import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { getCurrentAuthContext } from "@/modules/auth-server";
import { syncPendingTelegramLinkStatus } from "@/modules/telegram-server";

export const dynamic = "force-dynamic";

export async function GET() {
  const authCtx = await getCurrentAuthContext();
  if (!authCtx) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const h = await headers();
  const proto = h.get("x-forwarded-proto") ?? "https";
  const host = h.get("x-forwarded-host") ?? h.get("host");
  const origin = host ? `${proto}://${host}` : null;

  const status = await syncPendingTelegramLinkStatus(authCtx, origin);
  return NextResponse.json(status, {
    status: 200,
    headers: { "Cache-Control": "no-store" },
  });
}

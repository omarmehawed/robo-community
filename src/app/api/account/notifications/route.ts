import { type NextRequest, NextResponse } from "next/server";
import { getCurrentAuthContext } from "@/modules/auth-server";
import {
  listOwnPersistentInAppNotifications,
  markAllOwnInAppNotificationsRead,
  markOwnInAppNotificationRead,
} from "@/modules/notifications-server";

export async function GET() {
  const authCtx = await getCurrentAuthContext();
  if (!authCtx) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const data = await listOwnPersistentInAppNotifications(authCtx.userId, 10);
  return NextResponse.json(data, {
    status: 200,
    headers: { "Cache-Control": "no-store, private" },
  });
}

export async function PATCH(request: NextRequest) {
  const authCtx = await getCurrentAuthContext();
  if (!authCtx) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  let body: { notificationId?: string; markAllRead?: boolean } = {};
  try {
    body = (await request.json()) as { notificationId?: string; markAllRead?: boolean };
  } catch {
    body = {};
  }

  if (body.markAllRead) {
    await markAllOwnInAppNotificationsRead(authCtx.userId);
    return NextResponse.json({ ok: true });
  }

  if (typeof body.notificationId === "string" && body.notificationId.trim().length > 0) {
    await markOwnInAppNotificationRead(authCtx.userId, body.notificationId.trim());
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json(
    { error: "notificationId or markAllRead is required." },
    { status: 400 },
  );
}

import { type NextRequest, NextResponse } from "next/server";
import { AppError } from "@/lib/errors";
import { getCurrentAuthContext } from "@/modules/auth-server";
import {
  previewBroadcastAudience,
  type AudienceSelectionInput,
} from "@/modules/notifications-server";

export async function POST(request: NextRequest) {
  const authCtx = await getCurrentAuthContext();
  if (!authCtx) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  let body: Partial<AudienceSelectionInput>;
  try {
    body = (await request.json()) as Partial<AudienceSelectionInput>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  try {
    const preview = await previewBroadcastAudience(authCtx, {
      audienceType: body.audienceType ?? "ALL_ACTIVE_USERS",
      committeeId: body.committeeId ?? null,
      selectedUserIds: Array.isArray(body.selectedUserIds) ? body.selectedUserIds : [],
    });
    return NextResponse.json(preview, {
      status: 200,
      headers: { "Cache-Control": "no-store, private" },
    });
  } catch (error) {
    if (error instanceof AppError) {
      return NextResponse.json({ error: error.message }, { status: error.httpStatus });
    }
    return NextResponse.json({ error: "Failed to resolve audience preview." }, { status: 500 });
  }
}

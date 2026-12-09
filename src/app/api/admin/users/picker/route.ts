import { type NextRequest, NextResponse } from "next/server";
import { searchUsersForPicker } from "@/modules/admin-server";
import { getCurrentAuthContext } from "@/modules/auth-server";
import { hasPermission, PERMISSIONS } from "@/modules/rbac";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const authCtx = await getCurrentAuthContext();
  if (!authCtx) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const allowed =
    hasPermission(authCtx, PERMISSIONS.MEMBERS_CREATE) ||
    hasPermission(authCtx, PERMISSIONS.MEMBERS_DIRECTORY_VIEW) ||
    hasPermission(authCtx, PERMISSIONS.LEADERSHIP_ASSIGN_BOARD) ||
    hasPermission(authCtx, PERMISSIONS.LEADERSHIP_ASSIGN_COMMITTEE) ||
    hasPermission(authCtx, PERMISSIONS.SYSTEM_USERS_MANAGE);

  if (!allowed) {
    return NextResponse.json({ error: "Insufficient permissions." }, { status: 403 });
  }

  const rawQ = request.nextUrl.searchParams.get("q") ?? "";
  const items = await searchUsersForPicker(rawQ);

  return NextResponse.json({ items }, { status: 200, headers: { "Cache-Control": "no-store" } });
}

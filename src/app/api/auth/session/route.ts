import { NextResponse } from "next/server";
import { getCurrentAuthContext } from "@/modules/auth-server";

export async function GET(): Promise<NextResponse> {
  const ctx = await getCurrentAuthContext();
  if (!ctx) {
    return NextResponse.json(
      { ok: false, authenticated: false, user: null },
      { status: 401, headers: { "Cache-Control": "no-store" } },
    );
  }

  return NextResponse.json(
    {
      ok: true,
      authenticated: true,
      user: {
        id: ctx.userId,
        username: ctx.username,
        displayName: ctx.displayName,
        systemRole: ctx.systemRole,
        functionalRole: ctx.functionalRole,
        membershipStatus: ctx.membershipStatus,
        activeCommitteeId: ctx.activeCommitteeId,
        permissions: ctx.permissions,
        effectiveGrants: ctx.effectiveGrants,
      },
    },
    { status: 200, headers: { "Cache-Control": "no-store" } },
  );
}

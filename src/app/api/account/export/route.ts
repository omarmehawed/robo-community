import { type NextRequest, NextResponse } from "next/server";
import { AppError } from "@/lib/errors";
import { exportOwnDataJson } from "@/modules/account-server";
import { getCurrentAuthContext } from "@/modules/auth-server";

export async function GET(request: NextRequest) {
  const authCtx = await getCurrentAuthContext();
  if (!authCtx) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const forwarded = request.headers.get("x-forwarded-for");
  const ipAddress = forwarded
    ? (forwarded.split(",")[0]?.trim() ?? null)
    : request.headers.get("x-real-ip");
  const userAgent = request.headers.get("user-agent");

  try {
    const result = await exportOwnDataJson(authCtx, { ipAddress, userAgent });
    return new NextResponse(result.json, {
      status: 200,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": `attachment; filename="${result.filename}"`,
        "Cache-Control": "no-store, private",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    if (error instanceof AppError) {
      return NextResponse.json({ error: error.message }, { status: error.httpStatus });
    }
    return NextResponse.json({ error: "Failed to export account data." }, { status: 500 });
  }
}

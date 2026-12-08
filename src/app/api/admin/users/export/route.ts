import { type NextRequest, NextResponse } from "next/server";
import { AppError } from "@/lib/errors";
import { exportSelectedUsersCsv } from "@/modules/admin-server";
import { getCurrentAuthContext } from "@/modules/auth-server";

export async function POST(request: NextRequest) {
  const authCtx = await getCurrentAuthContext();
  if (!authCtx) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  let userIds: string[] = [];
  try {
    const body = (await request.json()) as { userIds?: unknown };
    if (Array.isArray(body?.userIds)) {
      userIds = body.userIds.filter((item): item is string => typeof item === "string");
    }
  } catch {
    userIds = [];
  }

  const forwarded = request.headers.get("x-forwarded-for");
  const ipAddress = forwarded
    ? (forwarded.split(",")[0]?.trim() ?? null)
    : request.headers.get("x-real-ip");
  const userAgent = request.headers.get("user-agent");

  try {
    const result = await exportSelectedUsersCsv(authCtx, userIds, { ipAddress, userAgent });
    return new NextResponse(result.csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${result.filename}"`,
        "Cache-Control": "no-store, private",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    if (error instanceof AppError) {
      return NextResponse.json({ error: error.message }, { status: error.httpStatus });
    }
    return NextResponse.json({ error: "Failed to export CSV." }, { status: 500 });
  }
}

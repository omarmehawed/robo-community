import { NextResponse } from "next/server";
import { resolveAuthorizedFileDelivery } from "@/lib/storage";
import { getCurrentAuthContext } from "@/modules/auth-server";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Resource-level authorized file delivery endpoint (`/api/files/[id]`).
 * Never exposes raw R2 credentials or private object keys.
 */
export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  if (!UUID_RE.test(id)) {
    return NextResponse.json({ error: "Invalid file identifier." }, { status: 400 });
  }

  const authCtx = await getCurrentAuthContext();
  const result = await resolveAuthorizedFileDelivery(id, authCtx);

  if (result.kind === "error") {
    return NextResponse.json(
      { error: result.message },
      { status: result.status, headers: { "Cache-Control": "no-store" } },
    );
  }

  return new NextResponse(new Uint8Array(result.body), {
    status: 200,
    headers: {
      "Content-Type": result.mimeType,
      "Content-Disposition": `${result.isPublic ? "inline" : "attachment"}; filename="${result.originalName}"`,
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": result.isPublic ? "public, max-age=3600" : "private, no-store",
    },
  });
}

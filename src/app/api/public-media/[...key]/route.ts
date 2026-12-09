import { NextResponse } from "next/server";
import { AppError } from "@/lib/errors";
import { assertValidStorageKey, getR2Object } from "@/lib/storage";

/**
 * Controlled public-only R2 media delivery endpoint (`/api/public-media/public/...`).
 * - Strictly serves ONLY objects under the `public/` prefix of the single `robo-storage` bucket.
 * - Rejects `private/` paths, traversal attempts, and directory listing with 403/400.
 * - Never exposes R2 credentials.
 */
export async function GET(_request: Request, context: { params: Promise<{ key: string[] }> }) {
  const { key: rawSegments } = await context.params;
  if (!Array.isArray(rawSegments) || rawSegments.length < 3) {
    return NextResponse.json(
      { error: "Object listing and root access are forbidden." },
      { status: 403, headers: { "Cache-Control": "no-store" } },
    );
  }

  const storageKey = rawSegments.join("/");

  try {
    assertValidStorageKey(storageKey, "PUBLIC");
  } catch {
    return NextResponse.json(
      { error: "Access denied: only validated public/ objects may be served here." },
      { status: 403, headers: { "Cache-Control": "no-store" } },
    );
  }

  try {
    const obj = await getR2Object(storageKey);
    return new NextResponse(new Uint8Array(obj.body), {
      status: 200,
      headers: {
        "Content-Type": obj.contentType,
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch (error) {
    if (error instanceof AppError && error.httpStatus === 404) {
      return NextResponse.json(
        { error: "Public object not found." },
        { status: 404, headers: { "Cache-Control": "no-store" } },
      );
    }
    return NextResponse.json(
      { error: "Public media service temporarily unavailable." },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}

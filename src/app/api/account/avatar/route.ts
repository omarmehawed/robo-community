import { type NextRequest, NextResponse } from "next/server";
import { AppError } from "@/lib/errors";
import { uploadStoredFile } from "@/lib/storage";
import { removeOwnAvatarFile, setOwnAvatarFile } from "@/modules/account-server";
import { getCurrentAuthContext } from "@/modules/auth-server";

const MAX_AVATAR_BYTES = 2 * 1024 * 1024; // 2 MB
const ALLOWED_AVATAR_MIME_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

export async function POST(request: NextRequest) {
  const authCtx = await getCurrentAuthContext();
  if (!authCtx) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ error: "Invalid multipart form data." }, { status: 400 });
  }

  const file = formData.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Avatar image file is required." }, { status: 400 });
  }

  if (!ALLOWED_AVATAR_MIME_TYPES.has(file.type)) {
    return NextResponse.json(
      { error: "Only JPG, PNG, and WebP images are supported for avatars." },
      { status: 400 },
    );
  }

  if (file.size <= 0 || file.size > MAX_AVATAR_BYTES) {
    return NextResponse.json(
      { error: "Avatar image must be between 1 byte and 2 MB." },
      { status: 400 },
    );
  }

  try {
    const buffer = Buffer.from(await file.arrayBuffer());
    const stored = await uploadStoredFile({
      buffer,
      originalName: file.name || "avatar",
      mimeType: file.type,
      visibility: "PRIVATE",
      module: "USER_AVATAR",
      uploadedById: authCtx.userId,
    });

    await setOwnAvatarFile(authCtx, stored.id, {
      sizeBytes: stored.sizeBytes,
      mimeType: stored.mimeType,
    });

    return NextResponse.json(
      {
        avatarFileId: stored.id,
        url: `/api/files/${stored.id}`,
      },
      { status: 201 },
    );
  } catch (error) {
    if (error instanceof AppError) {
      return NextResponse.json({ error: error.message }, { status: error.httpStatus });
    }
    return NextResponse.json(
      { error: "Avatar storage is currently unavailable. Please try again later." },
      { status: 503 },
    );
  }
}

export async function DELETE() {
  const authCtx = await getCurrentAuthContext();
  if (!authCtx) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  await removeOwnAvatarFile(authCtx);
  return NextResponse.json({ ok: true });
}

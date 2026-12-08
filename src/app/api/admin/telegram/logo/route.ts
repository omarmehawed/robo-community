import { headers } from "next/headers";
import { type NextRequest, NextResponse } from "next/server";
import { AppError } from "@/lib/errors";
import { uploadStoredFile } from "@/lib/storage";
import { getCurrentAuthContext } from "@/modules/auth-server";
import { hasPermission, PERMISSIONS } from "@/modules/rbac";
import { updateTelegramBotLogo } from "@/modules/telegram-server";

const MAX_LOGO_BYTES = 2 * 1024 * 1024; // 2 MB
const ALLOWED_LOGO_MIME_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

async function getMeta() {
  const h = await headers();
  const forwarded = h.get("x-forwarded-for");
  return {
    ipAddress: forwarded ? (forwarded.split(",")[0]?.trim() ?? null) : h.get("x-real-ip"),
    userAgent: h.get("user-agent"),
  };
}

export async function POST(request: NextRequest) {
  const authCtx = await getCurrentAuthContext();
  if (!authCtx) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }
  if (!hasPermission(authCtx, PERMISSIONS.TELEGRAM_CREDENTIALS_MANAGE)) {
    return NextResponse.json({ error: "Insufficient permissions." }, { status: 403 });
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ error: "Invalid multipart form data." }, { status: 400 });
  }

  const file = formData.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Bot logo image file is required." }, { status: 400 });
  }

  if (!ALLOWED_LOGO_MIME_TYPES.has(file.type)) {
    return NextResponse.json(
      { error: "Only JPG, PNG, and WebP images are supported for the bot logo." },
      { status: 400 },
    );
  }

  if (file.size <= 0 || file.size > MAX_LOGO_BYTES) {
    return NextResponse.json(
      { error: "Bot logo image must be between 1 byte and 2 MB." },
      { status: 400 },
    );
  }

  try {
    const buffer = Buffer.from(await file.arrayBuffer());
    const stored = await uploadStoredFile({
      buffer,
      originalName: file.name || "telegram-bot-logo",
      mimeType: file.type,
      visibility: "PUBLIC",
      module: "CMS_MEDIA",
      uploadedById: authCtx.userId,
    });

    await updateTelegramBotLogo(authCtx, stored.id, await getMeta());

    return NextResponse.json(
      {
        botLogoFileId: stored.id,
        url: `/api/files/${stored.id}`,
      },
      { status: 201 },
    );
  } catch (error) {
    if (error instanceof AppError) {
      return NextResponse.json({ error: error.message }, { status: error.httpStatus });
    }
    return NextResponse.json(
      { error: "Logo storage is currently unavailable. Please try again later." },
      { status: 503 },
    );
  }
}

export async function DELETE() {
  const authCtx = await getCurrentAuthContext();
  if (!authCtx) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }
  if (!hasPermission(authCtx, PERMISSIONS.TELEGRAM_CREDENTIALS_MANAGE)) {
    return NextResponse.json({ error: "Insufficient permissions." }, { status: 403 });
  }

  await updateTelegramBotLogo(authCtx, null, await getMeta());
  return NextResponse.json({ ok: true });
}

import crypto from "node:crypto";

export type AllowedStorageVisibility = "PRIVATE" | "PUBLIC";

export type AllowedStorageModule =
  | "COMPETITION_SUBMISSION"
  | "COMPETITION_RESULT_EVIDENCE"
  | "COMPETITION_STAGE_FILE"
  | "COMPETITION_COVER"
  | "CMS_MEDIA"
  | "USER_AVATAR";

export const PRIVATE_ONLY_MODULES: ReadonlySet<AllowedStorageModule> = new Set([
  "COMPETITION_SUBMISSION",
  "COMPETITION_RESULT_EVIDENCE",
  "COMPETITION_STAGE_FILE",
  "USER_AVATAR",
]);

export const ALLOWED_PRIVATE_MIME_TYPES: Record<string, string> = {
  "application/pdf": "pdf",
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
  "application/zip": "zip",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation": "pptx",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "docx",
  "text/plain": "txt",
};

export const ALLOWED_PUBLIC_MIME_TYPES: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
};

export function sanitizeOriginalFilename(name: string): string {
  const base = name.split(/[/\\]/).pop() ?? "file";
  const cleaned = base.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 120);
  return cleaned.length > 0 ? cleaned : "file";
}

/**
 * Enforces strict separation between private and public prefixes and prevents
 * private modules from ever being uploaded as PUBLIC.
 */
export function assertStorageVisibilityPolicy(
  module: AllowedStorageModule,
  visibility: AllowedStorageVisibility,
): void {
  if (PRIVATE_ONLY_MODULES.has(module) && visibility === "PUBLIC") {
    throw new Error(`Module ${module} is strictly PRIVATE and cannot be stored as PUBLIC.`);
  }
}

/**
 * Validates file magic bytes for binary formats to prevent MIME spoofing.
 */
export function verifyFileMagicBytes(buffer: Buffer, mimeType: string): boolean {
  if (buffer.length === 0) return false;

  switch (mimeType) {
    case "application/pdf":
      return buffer.length >= 4 && buffer.subarray(0, 4).toString("ascii") === "%PDF";
    case "image/png":
      return (
        buffer.length >= 8 &&
        buffer[0] === 0x89 &&
        buffer[1] === 0x50 &&
        buffer[2] === 0x4e &&
        buffer[3] === 0x47
      );
    case "image/jpeg":
      return buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
    case "image/webp":
      return (
        buffer.length >= 12 &&
        buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
        buffer.subarray(8, 12).toString("ascii") === "WEBP"
      );
    case "application/zip":
    case "application/vnd.openxmlformats-officedocument.presentationml.presentation":
    case "application/vnd.openxmlformats-officedocument.wordprocessingml.document":
      return buffer.length >= 4 && buffer[0] === 0x50 && buffer[1] === 0x4b;
    case "text/plain":
      // Reject NUL bytes in plain text
      return !buffer.includes(0x00);
    default:
      return false;
  }
}

/**
 * Generates an opaque, collision-free object key with isolated public/private prefix.
 * Never trusts user-supplied filenames or path segments.
 */
export function generateSafeObjectKey(
  visibility: AllowedStorageVisibility,
  module: AllowedStorageModule,
  mimeType: string,
  now: Date = new Date(),
): string {
  assertStorageVisibilityPolicy(module, visibility);

  const allowMap = visibility === "PUBLIC" ? ALLOWED_PUBLIC_MIME_TYPES : ALLOWED_PRIVATE_MIME_TYPES;
  const ext = allowMap[mimeType];
  if (!ext) {
    throw new Error(`Unsupported MIME type "${mimeType}" for ${visibility} storage.`);
  }

  const prefix = visibility === "PUBLIC" ? "public" : "private";
  const modSlug = module.toLowerCase().replace(/_/g, "-");
  const yyyy = String(now.getUTCFullYear());
  const mm = String(now.getUTCMonth() + 1).padStart(2, "0");
  const uuid = crypto.randomUUID();
  return `${prefix}/${modSlug}/${yyyy}/${mm}/${uuid}.${ext}`;
}

export function computeSha256Hex(buffer: Buffer): string {
  return crypto.createHash("sha256").update(buffer).digest("hex");
}

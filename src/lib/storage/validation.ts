import crypto from "node:crypto";

export type AllowedStorageVisibility = "PRIVATE" | "PUBLIC";

export type AllowedStorageModule =
  | "COMPETITION_SUBMISSION"
  | "COMPETITION_RESULT_EVIDENCE"
  | "COMPETITION_STAGE_FILE"
  | "COMPETITION_COVER"
  | "CMS_MEDIA"
  | "USER_AVATAR";

export type CanonicalPublicPrefix =
  "public/users/avatars" | "public/leadership" | "public/committees" | "public/uploads";

export type CanonicalPrivatePrefix =
  "private/members" | "private/documents" | "private/attachments" | "private/temporary";

export type CanonicalStoragePrefix = CanonicalPublicPrefix | CanonicalPrivatePrefix;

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

const SAFE_KEY_SEGMENT_RE = /^[a-zA-Z0-9._-]+$/;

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
 * Validates that an R2 object key is strictly well-formed, free of path traversal
 * or control characters, and belongs to either `public/` or `private/`.
 */
export function assertValidStorageKey(
  storageKey: string,
  expectedVisibility?: AllowedStorageVisibility,
): void {
  if (!storageKey || storageKey.length > 512) {
    throw new Error("Invalid storage object key length.");
  }
  if (
    storageKey.startsWith("/") ||
    storageKey.endsWith("/") ||
    storageKey.includes("\\") ||
    storageKey.includes("..") ||
    storageKey.includes("//") ||
    /[\x00-\x1f\x7f]/.test(storageKey)
  ) {
    throw new Error("Invalid storage object key: path traversal or control characters detected.");
  }

  const segments = storageKey.split("/");
  if (segments.length < 3) {
    throw new Error("Invalid storage object key: must include root prefix and object path.");
  }
  const root = segments[0];
  if (root !== "public" && root !== "private") {
    throw new Error('Invalid storage object key: root prefix must be "public/" or "private/".');
  }
  if (expectedVisibility === "PUBLIC" && root !== "public") {
    throw new Error('Public storage access rejected: object key must start with "public/".');
  }
  if (expectedVisibility === "PRIVATE" && root !== "private") {
    throw new Error('Private storage access rejected: object key must start with "private/".');
  }

  for (const segment of segments) {
    if (!segment || segment === "." || segment === ".." || !SAFE_KEY_SEGMENT_RE.test(segment)) {
      throw new Error("Invalid storage object key segment.");
    }
  }
}

export function isPublicStorageKey(storageKey: string): boolean {
  try {
    assertValidStorageKey(storageKey, "PUBLIC");
    return true;
  } catch {
    return false;
  }
}

export function isPrivateStorageKey(storageKey: string): boolean {
  try {
    assertValidStorageKey(storageKey, "PRIVATE");
    return true;
  } catch {
    return false;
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
 * Resolves the canonical single-bucket prefix (`robo-storage/public/...` or `private/...`)
 * for a given module and visibility.
 */
export function resolveCanonicalPrefix(
  visibility: AllowedStorageVisibility,
  module: AllowedStorageModule,
  customPrefix?: CanonicalStoragePrefix,
): CanonicalStoragePrefix {
  if (customPrefix) {
    if (visibility === "PUBLIC" && !customPrefix.startsWith("public/")) {
      throw new Error("Public uploads must use a public/ prefix.");
    }
    if (visibility === "PRIVATE" && !customPrefix.startsWith("private/")) {
      throw new Error("Private uploads must use a private/ prefix.");
    }
    return customPrefix;
  }

  if (visibility === "PUBLIC") {
    switch (module) {
      case "COMPETITION_COVER":
      case "CMS_MEDIA":
        return "public/uploads";
      default:
        return "public/uploads";
    }
  }

  switch (module) {
    case "USER_AVATAR":
      return "private/members";
    case "COMPETITION_SUBMISSION":
    case "COMPETITION_RESULT_EVIDENCE":
      return "private/documents";
    case "COMPETITION_STAGE_FILE":
      return "private/attachments";
    default:
      return "private/documents";
  }
}

/**
 * Generates an opaque, collision-free object key under the single-bucket `robo-storage`
 * `public/` or `private/` prefix hierarchy. Never trusts user-supplied filenames.
 */
export function generateSafeObjectKey(
  visibility: AllowedStorageVisibility,
  module: AllowedStorageModule,
  mimeType: string,
  now: Date = new Date(),
  customPrefix?: CanonicalStoragePrefix,
): string {
  assertStorageVisibilityPolicy(module, visibility);

  const allowMap = visibility === "PUBLIC" ? ALLOWED_PUBLIC_MIME_TYPES : ALLOWED_PRIVATE_MIME_TYPES;
  const ext = allowMap[mimeType];
  if (!ext) {
    throw new Error(`Unsupported MIME type "${mimeType}" for ${visibility} storage.`);
  }

  const basePrefix = resolveCanonicalPrefix(visibility, module, customPrefix);
  const yyyy = String(now.getUTCFullYear());
  const mm = String(now.getUTCMonth() + 1).padStart(2, "0");
  const uuid = crypto.randomUUID();
  const key = `${basePrefix}/${yyyy}/${mm}/${uuid}.${ext}`;
  assertValidStorageKey(key, visibility);
  return key;
}

export function computeSha256Hex(buffer: Buffer): string {
  return crypto.createHash("sha256").update(buffer).digest("hex");
}

import "server-only";
import { AuditResult, type StorageModule, type StorageVisibility } from "@/generated/prisma/client";
import { ConflictError, NotFoundError, ValidationError } from "@/lib/errors";
import { getPrismaClient } from "@/lib/prisma";
import { recordAuditEvent } from "@/modules/audit";
import { deleteR2Object, getR2ConfigStatus, getR2Object, putR2Object } from "./r2-client";
import {
  type AllowedStorageModule,
  type AllowedStorageVisibility,
  type CanonicalStoragePrefix,
  assertStorageVisibilityPolicy,
  computeSha256Hex,
  generateSafeObjectKey,
  sanitizeOriginalFilename,
  verifyFileMagicBytes,
} from "./validation";

export interface UploadStoredFileInput {
  buffer: Buffer;
  originalName: string;
  mimeType: string;
  visibility: AllowedStorageVisibility;
  module: AllowedStorageModule;
  uploadedById: string;
  /** Optional explicit single-bucket prefix (e.g. "public/leadership", "private/members"). */
  prefix?: CanonicalStoragePrefix;
}

/**
 * Validates file policy, MIME type, magic bytes, and size, uploads durably to Cloudflare R2,
 * and persists metadata in `stored_files`. Cleans up the R2 object if DB persistence fails.
 */
export async function uploadStoredFile(input: UploadStoredFileInput) {
  const status = getR2ConfigStatus();
  if (input.buffer.length === 0) {
    throw new ValidationError("Uploaded file is empty.");
  }
  if (input.buffer.length > status.maxUploadBytes) {
    throw new ValidationError(
      `File exceeds the maximum allowed upload size of ${Math.round(status.maxUploadBytes / (1024 * 1024))} MB.`,
    );
  }

  try {
    assertStorageVisibilityPolicy(input.module, input.visibility);
  } catch (err) {
    throw new ValidationError(err instanceof Error ? err.message : "Invalid storage visibility.");
  }

  let storageKey: string;
  try {
    storageKey = generateSafeObjectKey(
      input.visibility,
      input.module,
      input.mimeType,
      new Date(),
      input.prefix,
    );
  } catch (err) {
    throw new ValidationError(err instanceof Error ? err.message : "Unsupported file type.");
  }

  if (!verifyFileMagicBytes(input.buffer, input.mimeType)) {
    throw new ValidationError("File content signature does not match the declared MIME type.");
  }

  const sha256 = computeSha256Hex(input.buffer);
  const safeName = sanitizeOriginalFilename(input.originalName);

  await putR2Object(storageKey, input.buffer, input.mimeType);

  const prisma = getPrismaClient();
  try {
    const record = await prisma.storedFile.create({
      data: {
        storageKey,
        originalName: safeName,
        mimeType: input.mimeType,
        sizeBytes: input.buffer.length,
        sha256,
        visibility: input.visibility as StorageVisibility,
        module: input.module as StorageModule,
        uploadedById: input.uploadedById,
      },
    });

    await recordAuditEvent({
      actorUserId: input.uploadedById,
      action: "STORAGE_FILE_UPLOADED",
      targetType: "StoredFile",
      targetId: record.id,
      result: AuditResult.SUCCESS,
      metadata: {
        module: input.module,
        visibility: input.visibility,
        mimeType: input.mimeType,
        sizeBytes: input.buffer.length,
      },
    });

    return record;
  } catch (dbErr) {
    // Prevent orphaned R2 objects if metadata persistence fails
    await deleteR2Object(storageKey).catch(() => {});
    throw dbErr;
  }
}

export async function getStoredFileMetadata(fileId: string) {
  const prisma = getPrismaClient();
  return prisma.storedFile.findUnique({ where: { id: fileId } });
}

export async function fetchStoredFileBytes(storageKey: string) {
  return getR2Object(storageKey);
}

/**
 * Deletes a stored file only if it is no longer referenced by any valid record.
 */
export async function deleteStoredFileIfUnreferenced(fileId: string, actorUserId: string) {
  const prisma = getPrismaClient();
  const file = await prisma.storedFile.findUnique({ where: { id: fileId } });
  if (!file) throw new NotFoundError("Stored file not found.");

  const [subCount, resCount, coverCount] = await Promise.all([
    prisma.competitionSubmission.count({ where: { fileId } }),
    prisma.competitionResult.count({ where: { evidenceFileId: fileId } }),
    prisma.competition.count({ where: { coverImageFileId: fileId } }),
  ]);

  if (subCount > 0 || resCount > 0 || coverCount > 0) {
    throw new ConflictError("Cannot delete a file that is still referenced by active records.");
  }

  await deleteR2Object(file.storageKey);
  await prisma.storedFile.delete({ where: { id: fileId } });

  await recordAuditEvent({
    actorUserId,
    action: "STORAGE_FILE_DELETED",
    targetType: "StoredFile",
    targetId: fileId,
    result: AuditResult.SUCCESS,
  });
}

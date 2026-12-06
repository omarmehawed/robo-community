import "server-only";
import { type AuditResult, type Prisma } from "@/generated/prisma/client";
import { logger, redactSensitiveData } from "@/lib/logging";
import { getPrismaClient } from "@/lib/prisma";

export interface RecordAuditEventInput {
  actorUserId?: string | null;
  action: string;
  targetType?: string | null;
  targetId?: string | null;
  result: AuditResult;
  ipAddress?: string | null;
  userAgent?: string | null;
  metadata?: Record<string, unknown>;
}

/**
 * Append-only audit log writer.
 * Automatically redacts sensitive keys (passwords, tokens, secrets) before storage.
 */
export async function recordAuditEvent(input: RecordAuditEventInput): Promise<void> {
  const sanitizedMetadata = input.metadata
    ? (redactSensitiveData(input.metadata) as Prisma.InputJsonValue)
    : undefined;

  try {
    const prisma = getPrismaClient();
    await prisma.auditLog.create({
      data: {
        actorUserId: input.actorUserId ?? null,
        action: input.action,
        targetType: input.targetType ?? null,
        targetId: input.targetId ?? null,
        result: input.result,
        ipAddress: input.ipAddress ?? null,
        userAgent: input.userAgent ? input.userAgent.slice(0, 512) : null,
        ...(sanitizedMetadata !== undefined ? { metadata: sanitizedMetadata } : {}),
      },
    });
  } catch (error) {
    logger.error("Failed to write audit log entry", {
      action: input.action,
      result: input.result,
      cause: error,
    });
  }
}

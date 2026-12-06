import "server-only";
import { type AuditResult, type Prisma } from "@/generated/prisma/client";
import { getPrismaClient } from "@/lib/prisma";
import { assertPermission, PERMISSIONS, type AuthPrincipal } from "@/modules/rbac";

export interface AuditLogQueryInput {
  action?: string;
  result?: AuditResult | "ALL";
  search?: string;
  page?: number;
  pageSize?: number;
}

export interface AuditLogListItem {
  id: string;
  action: string;
  result: AuditResult;
  targetType: string | null;
  targetId: string | null;
  actorUsername: string | null;
  ipAddress: string | null;
  createdAt: Date;
}

export interface AuditLogPageResult {
  items: AuditLogListItem[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
  distinctActions: string[];
}

/**
 * Read-only, immutable audit log explorer with server-side filtering and pagination.
 */
export async function queryAuditLogs(
  actor: AuthPrincipal,
  input: AuditLogQueryInput,
): Promise<AuditLogPageResult> {
  assertPermission(actor, PERMISSIONS.AUDIT_LOGS_VIEW);

  const pageSize = Math.min(Math.max(input.pageSize ?? 20, 5), 100);
  const page = Math.max(input.page ?? 1, 1);
  const skip = (page - 1) * pageSize;

  const where: Prisma.AuditLogWhereInput = {};
  if (input.action && input.action !== "ALL") {
    where.action = input.action;
  }
  if (input.result && input.result !== "ALL") {
    where.result = input.result;
  }
  if (input.search && input.search.trim().length > 0) {
    const q = input.search.trim();
    where.OR = [
      { action: { contains: q, mode: "insensitive" } },
      { targetId: { contains: q, mode: "insensitive" } },
      { targetType: { contains: q, mode: "insensitive" } },
      { actor: { username: { contains: q, mode: "insensitive" } } },
    ];
  }

  const prisma = getPrismaClient();
  const [totalCount, rows, actionGroups] = await Promise.all([
    prisma.auditLog.count({ where }),
    prisma.auditLog.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip,
      take: pageSize,
      include: {
        actor: {
          select: { username: true },
        },
      },
    }),
    prisma.auditLog.findMany({
      distinct: ["action"],
      select: { action: true },
      orderBy: { action: "asc" },
      take: 50,
    }),
  ]);

  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));

  return {
    items: rows.map((row) => ({
      id: row.id,
      action: row.action,
      result: row.result,
      targetType: row.targetType,
      targetId: row.targetId,
      actorUsername: row.actor?.username ?? null,
      ipAddress: row.ipAddress,
      createdAt: row.createdAt,
    })),
    totalCount,
    page,
    pageSize,
    totalPages,
    distinctActions: actionGroups.map((g) => g.action),
  };
}

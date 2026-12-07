import "server-only";
import { type AuditResult, type Prisma } from "@/generated/prisma/client";
import { buildPaginationMeta, normalizePagination } from "@/lib/pagination";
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
  assertPermission(actor, PERMISSIONS.SYSTEM_AUDIT_LOGS_VIEW);

  const { page, pageSize, skip, take } = normalizePagination({
    page: input.page,
    pageSize: input.pageSize,
  });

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
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      skip,
      take,
      select: {
        id: true,
        action: true,
        result: true,
        targetType: true,
        targetId: true,
        ipAddress: true,
        createdAt: true,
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

  const meta = buildPaginationMeta(totalCount, page, pageSize);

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
    totalCount: meta.totalCount,
    page: meta.page,
    pageSize: meta.pageSize,
    totalPages: meta.totalPages,
    distinctActions: actionGroups.map((g) => g.action),
  };
}

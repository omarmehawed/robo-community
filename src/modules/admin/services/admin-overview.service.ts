import "server-only";
import { checkDatabaseConnection, getPrismaClient } from "@/lib/prisma";
import { assertPermission, PERMISSIONS, type AuthPrincipal } from "@/modules/rbac";

export interface AdminOverviewData {
  systemStatus: {
    applicationStatus: "operational";
    databaseStatus: "connected" | "degraded";
    databaseLatencyMs: number | null;
    environment: string;
    authenticationMode: "postgresql_opaque_sessions";
  };
  stats: {
    totalUsers: number;
    activeUsers: number;
    activeSessions: number;
    totalRoles: number;
    totalPermissions: number;
    contactSubmissions: number;
    auditLogEntries: number;
    activeMembers: number;
    inactiveMembers: number;
    alumniMembers: number;
    totalCommittees: number;
    activeLeadershipCount: number;
    membersPerCommittee: {
      slug: string;
      code: string;
      nameEn: string;
      nameAr: string;
      activeCount: number;
    }[];
  };
  recentAuditEvents: {
    id: string;
    action: string;
    result: "SUCCESS" | "FAILURE" | "DENIED";
    targetType: string | null;
    targetId: string | null;
    actorUsername: string | null;
    createdAt: Date;
  }[];
}

/**
 * Loads real, database-backed Admin Overview metrics and system status.
 * Optimized to collapse repeated counts via `groupBy`, use `_count` instead of
 * hydrating committee membership rows, and project only needed AuditLog columns.
 */
export async function getAdminOverviewData(actor: AuthPrincipal): Promise<AdminOverviewData> {
  assertPermission(actor, PERMISSIONS.ADMIN_DASHBOARD_VIEW);

  const prisma = getPrismaClient();
  const now = new Date();

  const [
    dbHealth,
    usersByStatus,
    membersByStatus,
    activeSessions,
    totalRoles,
    totalPermissions,
    contactSubmissions,
    auditLogEntries,
    activeLeadershipCount,
    committees,
    recentLogs,
  ] = await Promise.all([
    checkDatabaseConnection(),
    prisma.user.groupBy({
      by: ["status"],
      _count: { _all: true },
    }),
    prisma.member.groupBy({
      by: ["status"],
      _count: { _all: true },
    }),
    prisma.session.count({ where: { revokedAt: null, expiresAt: { gt: now } } }),
    prisma.functionalRole.count(),
    prisma.permission.count({ where: { isActive: true } }),
    prisma.contactSubmission.count(),
    prisma.auditLog.count(),
    prisma.functionalRoleAssignment.count({
      where: {
        endedAt: null,
        member: { status: "ACTIVE" },
        roleKey: { in: ["BOARD_HEAD", "BOARD_VICE_HEAD", "COMMITTEE_HEAD", "COMMITTEE_VICE_HEAD"] },
      },
    }),
    prisma.committee.findMany({
      orderBy: { code: "asc" },
      select: {
        slug: true,
        code: true,
        nameEn: true,
        nameAr: true,
        _count: {
          select: {
            memberships: {
              where: { endedAt: null, member: { status: "ACTIVE" } },
            },
          },
        },
      },
    }),
    prisma.auditLog.findMany({
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: 8,
      select: {
        id: true,
        action: true,
        result: true,
        targetType: true,
        targetId: true,
        createdAt: true,
        actor: {
          select: { username: true },
        },
      },
    }),
  ]);

  let totalUsers = 0;
  let activeUsers = 0;
  for (const row of usersByStatus) {
    totalUsers += row._count._all;
    if (row.status === "ACTIVE") activeUsers = row._count._all;
  }

  let activeMembers = 0;
  let inactiveMembers = 0;
  let alumniMembers = 0;
  for (const row of membersByStatus) {
    if (row.status === "ACTIVE") activeMembers = row._count._all;
    else if (row.status === "INACTIVE") inactiveMembers = row._count._all;
    else if (row.status === "ALUMNI") alumniMembers = row._count._all;
  }

  return {
    systemStatus: {
      applicationStatus: "operational",
      databaseStatus: dbHealth.status === "up" ? "connected" : "degraded",
      databaseLatencyMs: dbHealth.latencyMs ?? null,
      environment: process.env.NODE_ENV ?? "development",
      authenticationMode: "postgresql_opaque_sessions",
    },
    stats: {
      totalUsers,
      activeUsers,
      activeSessions,
      totalRoles,
      totalPermissions,
      contactSubmissions,
      auditLogEntries,
      activeMembers,
      inactiveMembers,
      alumniMembers,
      totalCommittees: committees.length,
      activeLeadershipCount,
      membersPerCommittee: committees.map((c) => ({
        slug: c.slug,
        code: c.code,
        nameEn: c.nameEn,
        nameAr: c.nameAr,
        activeCount: c._count.memberships,
      })),
    },
    recentAuditEvents: recentLogs.map((log) => ({
      id: log.id,
      action: log.action,
      result: log.result,
      targetType: log.targetType,
      targetId: log.targetId,
      actorUsername: log.actor?.username ?? null,
      createdAt: log.createdAt,
    })),
  };
}

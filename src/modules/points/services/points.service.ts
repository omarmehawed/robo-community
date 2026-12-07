import { z } from "zod";
import {
  type AchievementCategory,
  type ApprovalStatus,
  AuditResult,
  type PointSource,
  type PointTransactionType,
  type RankKey,
} from "@/generated/prisma/client";
import {
  CACHE_TAGS,
  createPublicCachedQuery,
  invalidatePublicCache,
} from "@/lib/cache/public-cache";
import { ConflictError, NotFoundError, ValidationError } from "@/lib/errors";
import { buildPaginationMeta, normalizePagination } from "@/lib/pagination";
import { getPrismaClient } from "@/lib/prisma";
import { recordAuditEvent } from "@/modules/audit";
import {
  type AuthPrincipal,
  assertPermission,
  PERMISSIONS,
  resolveQueryScope,
} from "@/modules/rbac";

export interface LedgerEntryLike {
  amount: number;
  status: ApprovalStatus;
}

export function computePointsBalances(entries: readonly LedgerEntryLike[]): {
  approvedBalance: number;
  pendingBalance: number;
} {
  let approvedBalance = 0;
  let pendingBalance = 0;
  for (const entry of entries) {
    if (entry.status === "APPROVED") approvedBalance += entry.amount;
    else if (entry.status === "PENDING") pendingBalance += entry.amount;
  }
  return { approvedBalance, pendingBalance };
}

export interface RankRuleLike {
  key: RankKey;
  sortOrder: number;
  minApprovedPoints: number | null;
  requiredAchievementCount: number | null;
  autoPromotionEnabled: boolean;
}

export function determineEligibleRank(
  approvedPoints: number,
  approvedAchievementCount: number,
  definitions: readonly RankRuleLike[],
): RankKey | null {
  const sorted = [...definitions].sort((a, b) => b.sortOrder - a.sortOrder);
  for (const def of sorted) {
    if (!def.autoPromotionEnabled) continue;
    if (def.minApprovedPoints === null) continue;
    const pointsOk = approvedPoints >= def.minApprovedPoints;
    const achOk =
      def.requiredAchievementCount === null ||
      approvedAchievementCount >= def.requiredAchievementCount;
    if (pointsOk && achOk) return def.key;
  }
  return null;
}

export const submitPointSchema = z.object({
  memberId: z.string().uuid(),
  amount: z.coerce
    .number()
    .int()
    .refine((n) => n !== 0, "Points amount cannot be zero."),
  source: z
    .enum(["TASK", "TRAINING", "COMPETITION", "COMPETITION_WIN", "ACTIVITY", "CORRECTION"])
    .default("ACTIVITY"),
  sourceRefKey: z.string().trim().max(160).optional(),
  reason: z.string().trim().min(3).max(500),
});

export const correctionSchema = z.object({
  relatedTransactionId: z.string().uuid(),
  deltaAmount: z.coerce
    .number()
    .int()
    .refine((n) => n !== 0, "Correction delta cannot be zero."),
  reason: z.string().trim().min(5).max(500),
});

export const rankConfigSchema = z.object({
  key: z.enum(["ROOKIE", "ENGINEER", "INNOVATOR"]),
  minApprovedPoints: z.number().int().min(0).nullable(),
  requiredAchievementCount: z.number().int().min(0).nullable(),
  autoPromotionEnabled: z.boolean(),
});

export const createAchievementSchema = z.object({
  titleEn: z.string().trim().min(2).max(160),
  titleAr: z.string().trim().min(2).max(160),
  descriptionEn: z.string().trim().min(4).max(2000),
  descriptionAr: z.string().trim().min(4).max(2000),
  category: z.enum(["TECHNICAL", "COMPETITION", "TRAINING", "COMMUNITY", "ORGANIZATIONAL"]),
  memberId: z.string().uuid().optional().or(z.literal("")),
  committeeId: z.string().uuid().optional().or(z.literal("")),
  achievedAt: z.string().min(4),
  evidenceUrl: z.string().trim().url().optional().or(z.literal("")),
  isPublic: z.boolean().default(false),
});

const getCachedRankDefinitions = createPublicCachedQuery(
  async () => {
    const prisma = getPrismaClient();
    return prisma.rankDefinition.findMany({ orderBy: { sortOrder: "asc" } });
  },
  ["ref-rank-definitions"],
  { tags: [CACHE_TAGS.RANKS], revalidate: 3600 },
);

async function recalculateAutoRankForMember(memberId: string, actorUserId: string | null) {
  const prisma = getPrismaClient();
  const [approvedSum, achCount, defs, currentRank] = await Promise.all([
    prisma.pointTransaction.aggregate({
      where: { memberId, status: "APPROVED" },
      _sum: { amount: true },
    }),
    prisma.achievement.count({ where: { memberId, approvalStatus: "APPROVED" } }),
    getCachedRankDefinitions(),
    prisma.memberRankHistory.findFirst({ where: { memberId, endedAt: null } }),
  ]);

  const approvedBalance = approvedSum._sum.amount ?? 0;
  const eligible = determineEligibleRank(approvedBalance, achCount, defs);
  if (!eligible || currentRank?.rankKey === eligible) return;

  const now = new Date();
  await prisma.$transaction(async (tx) => {
    if (currentRank) {
      await tx.memberRankHistory.update({
        where: { id: currentRank.id },
        data: { endedAt: now },
      });
    }
    await tx.memberRankHistory.create({
      data: {
        memberId,
        rankKey: eligible,
        awardedById: actorUserId,
        reason: `Auto-evaluated at ${approvedBalance} approved points`,
        startedAt: now,
      },
    });
  });
}

export async function submitPointTransaction(
  actor: AuthPrincipal,
  rawInput: z.infer<typeof submitPointSchema>,
  meta: { ipAddress?: string | null; userAgent?: string | null },
) {
  const parsed = submitPointSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError(parsed.error.issues[0]?.message ?? "Invalid point transaction.");
  }

  const data = parsed.data;
  const prisma = getPrismaClient();
  const member = await prisma.member.findUnique({
    where: { id: data.memberId },
    include: { committeeMemberships: { where: { endedAt: null }, take: 1 } },
  });
  if (!member) throw new NotFoundError("Member not found.");

  const memberCommitteeId = member.committeeMemberships[0]?.committeeId ?? null;
  assertPermission(actor, PERMISSIONS.POINTS_SUBMIT, {
    ...(memberCommitteeId ? { committeeId: memberCommitteeId } : {}),
  });

  if (data.sourceRefKey) {
    const dup = await prisma.pointTransaction.findFirst({
      where: {
        memberId: data.memberId,
        source: data.source as PointSource,
        sourceRefKey: data.sourceRefKey,
      },
    });
    if (dup) {
      throw new ConflictError("A points transaction for this source reference already exists.");
    }
  }

  const created = await prisma.pointTransaction.create({
    data: {
      memberId: data.memberId,
      amount: data.amount,
      type: (data.amount < 0 ? "CORRECTION" : "AWARD") as PointTransactionType,
      source: data.source as PointSource,
      sourceRefKey: data.sourceRefKey || null,
      reason: data.reason,
      status: "PENDING",
      createdById: actor.userId,
    },
  });

  await recordAuditEvent({
    actorUserId: actor.userId,
    action: "POINTS_TRANSACTION_SUBMITTED",
    targetType: "PointTransaction",
    targetId: created.id,
    result: AuditResult.SUCCESS,
    ipAddress: meta.ipAddress ?? null,
    userAgent: meta.userAgent ?? null,
    metadata: { memberId: data.memberId, amount: data.amount, source: data.source },
  });

  return created;
}

export async function reviewPointTransaction(
  actor: AuthPrincipal,
  input: { transactionId: string; decision: "APPROVED" | "REJECTED"; reviewNote?: string },
  meta: { ipAddress?: string | null; userAgent?: string | null },
) {
  const prisma = getPrismaClient();
  const existing = await prisma.pointTransaction.findUnique({
    where: { id: input.transactionId },
  });
  if (!existing) throw new NotFoundError("Point transaction not found.");
  const targetMembership = await prisma.committeeMembership.findFirst({
    where: { memberId: existing.memberId, endedAt: null },
    select: { committeeId: true },
  });
  assertPermission(actor, PERMISSIONS.POINTS_APPROVE, {
    ...(targetMembership?.committeeId ? { committeeId: targetMembership.committeeId } : {}),
  });
  if (existing.status !== "PENDING") {
    throw new ConflictError("Only PENDING point transactions can be reviewed.");
  }

  const updated = await prisma.pointTransaction.update({
    where: { id: existing.id },
    data: {
      status: input.decision,
      reviewedById: actor.userId,
      reviewedAt: new Date(),
      reviewNote: input.reviewNote?.trim() || null,
    },
  });

  if (input.decision === "APPROVED") {
    await recalculateAutoRankForMember(existing.memberId, actor.userId);
  }

  await recordAuditEvent({
    actorUserId: actor.userId,
    action:
      input.decision === "APPROVED" ? "POINTS_TRANSACTION_APPROVED" : "POINTS_TRANSACTION_REJECTED",
    targetType: "PointTransaction",
    targetId: existing.id,
    result: AuditResult.SUCCESS,
    ipAddress: meta.ipAddress ?? null,
    userAgent: meta.userAgent ?? null,
    metadata: { memberId: existing.memberId, amount: existing.amount, decision: input.decision },
  });

  return updated;
}

export async function createCompensatingCorrection(
  actor: AuthPrincipal,
  rawInput: z.infer<typeof correctionSchema>,
  meta: { ipAddress?: string | null; userAgent?: string | null },
) {
  assertPermission(actor, PERMISSIONS.POINTS_CORRECT);

  const parsed = correctionSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError(parsed.error.issues[0]?.message ?? "Invalid correction request.");
  }

  const prisma = getPrismaClient();
  const original = await prisma.pointTransaction.findUnique({
    where: { id: parsed.data.relatedTransactionId },
  });
  if (!original) throw new NotFoundError("Original point transaction not found.");
  if (original.status !== "APPROVED") {
    throw new ConflictError("Compensating corrections apply only to APPROVED transactions.");
  }

  const now = new Date();
  const correction = await prisma.pointTransaction.create({
    data: {
      memberId: original.memberId,
      amount: parsed.data.deltaAmount,
      type: "CORRECTION",
      source: "CORRECTION",
      reason: parsed.data.reason,
      status: "APPROVED",
      createdById: actor.userId,
      reviewedById: actor.userId,
      reviewedAt: now,
      reviewNote: `Compensating correction for transaction ${original.id}`,
      relatedTransactionId: original.id,
    },
  });

  await recalculateAutoRankForMember(original.memberId, actor.userId);

  await recordAuditEvent({
    actorUserId: actor.userId,
    action: "POINTS_CORRECTION_CREATED",
    targetType: "PointTransaction",
    targetId: correction.id,
    result: AuditResult.SUCCESS,
    ipAddress: meta.ipAddress ?? null,
    userAgent: meta.userAgent ?? null,
    metadata: {
      originalTransactionId: original.id,
      memberId: original.memberId,
      deltaAmount: parsed.data.deltaAmount,
    },
  });

  return correction;
}

export async function updateRankDefinition(
  actor: AuthPrincipal,
  rawInput: z.infer<typeof rankConfigSchema>,
  meta: { ipAddress?: string | null; userAgent?: string | null },
) {
  assertPermission(actor, PERMISSIONS.RANKS_MANAGE);

  const parsed = rankConfigSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError(parsed.error.issues[0]?.message ?? "Invalid rank configuration.");
  }

  const prisma = getPrismaClient();
  const updated = await prisma.rankDefinition.update({
    where: { key: parsed.data.key },
    data: {
      minApprovedPoints: parsed.data.minApprovedPoints,
      requiredAchievementCount: parsed.data.requiredAchievementCount,
      autoPromotionEnabled: parsed.data.autoPromotionEnabled,
    },
  });

  invalidatePublicCache(CACHE_TAGS.RANKS);

  await recordAuditEvent({
    actorUserId: actor.userId,
    action: "RANK_DEFINITION_UPDATED",
    targetType: "RankDefinition",
    targetId: updated.id,
    result: AuditResult.SUCCESS,
    ipAddress: meta.ipAddress ?? null,
    userAgent: meta.userAgent ?? null,
    metadata: parsed.data,
  });

  return updated;
}

export async function createAchievement(
  actor: AuthPrincipal,
  rawInput: z.infer<typeof createAchievementSchema>,
  meta: { ipAddress?: string | null; userAgent?: string | null },
) {
  const parsed = createAchievementSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError(parsed.error.issues[0]?.message ?? "Invalid achievement details.");
  }

  assertPermission(actor, PERMISSIONS.ACHIEVEMENTS_CREATE, {
    ...(parsed.data.committeeId ? { committeeId: parsed.data.committeeId } : {}),
  });

  const achievedAt = new Date(parsed.data.achievedAt);
  if (Number.isNaN(achievedAt.getTime())) {
    throw new ValidationError("Invalid achievement date.");
  }

  const prisma = getPrismaClient();
  const created = await prisma.achievement.create({
    data: {
      titleEn: parsed.data.titleEn,
      titleAr: parsed.data.titleAr,
      descriptionEn: parsed.data.descriptionEn,
      descriptionAr: parsed.data.descriptionAr,
      category: parsed.data.category as AchievementCategory,
      memberId: parsed.data.memberId || null,
      committeeId: parsed.data.committeeId || null,
      achievedAt,
      evidenceUrl: parsed.data.evidenceUrl || null,
      approvalStatus: "PENDING",
      isPublic: parsed.data.isPublic,
    },
  });

  await recordAuditEvent({
    actorUserId: actor.userId,
    action: "ACHIEVEMENT_CREATED",
    targetType: "Achievement",
    targetId: created.id,
    result: AuditResult.SUCCESS,
    ipAddress: meta.ipAddress ?? null,
    userAgent: meta.userAgent ?? null,
    metadata: { category: created.category, isPublic: created.isPublic },
  });

  return created;
}

export async function reviewAchievement(
  actor: AuthPrincipal,
  input: { achievementId: string; approvalStatus: "APPROVED" | "REJECTED"; isPublic: boolean },
  meta: { ipAddress?: string | null; userAgent?: string | null },
) {
  assertPermission(actor, PERMISSIONS.ACHIEVEMENTS_MANAGE);

  const prisma = getPrismaClient();
  const updated = await prisma.achievement.update({
    where: { id: input.achievementId },
    data: {
      approvalStatus: input.approvalStatus,
      isPublic: input.approvalStatus === "APPROVED" ? input.isPublic : false,
      approvedById: actor.userId,
      approvedAt: new Date(),
    },
  });

  if (updated.memberId && input.approvalStatus === "APPROVED") {
    await recalculateAutoRankForMember(updated.memberId, actor.userId);
  }

  invalidatePublicCache(CACHE_TAGS.PUBLIC_ACHIEVEMENTS);

  await recordAuditEvent({
    actorUserId: actor.userId,
    action: "ACHIEVEMENT_REVIEWED",
    targetType: "Achievement",
    targetId: updated.id,
    result: AuditResult.SUCCESS,
    ipAddress: meta.ipAddress ?? null,
    userAgent: meta.userAgent ?? null,
    metadata: { approvalStatus: updated.approvalStatus, isPublic: updated.isPublic },
  });

  return updated;
}

export async function getAdminPointsDashboardData(
  actor: AuthPrincipal,
  query?: { page?: number; pageSize?: number },
) {
  const scope = resolveQueryScope(actor, PERMISSIONS.POINTS_VIEW);
  const { page, pageSize, skip, take } = normalizePagination({
    page: query?.page,
    pageSize: query?.pageSize,
  });

  const prisma = getPrismaClient();
  const members = await prisma.member.findMany({
    where:
      scope.mode === "COMMITTEE"
        ? {
            status: "ACTIVE",
            committeeMemberships: { some: { endedAt: null, committeeId: scope.committeeId } },
          }
        : scope.mode === "OWN"
          ? { userId: actor.userId }
          : { status: "ACTIVE" },
    orderBy: { fullNameEn: "asc" },
    select: { id: true, memberCode: true, fullNameEn: true, fullNameAr: true, status: true },
  });

  const scopedMemberIds = members.map((m) => m.id);
  const memberFilter = scope.mode === "GLOBAL" ? {} : { memberId: { in: scopedMemberIds } };
  const achievementWhere =
    scope.mode === "COMMITTEE"
      ? {
          OR: [{ committeeId: scope.committeeId }, { memberId: { in: scopedMemberIds } }],
        }
      : scope.mode === "OWN"
        ? { memberId: { in: scopedMemberIds } }
        : {};

  const [txAggregates, totalTransactions, transactions, ranks, achievements, approvedAchievements] =
    await Promise.all([
      prisma.pointTransaction.groupBy({
        by: ["status"],
        where: memberFilter,
        _sum: { amount: true },
        _count: { _all: true },
      }),
      prisma.pointTransaction.count({ where: memberFilter }),
      prisma.pointTransaction.findMany({
        where: memberFilter,
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        skip,
        take,
      }),
      getCachedRankDefinitions(),
      prisma.achievement.findMany({
        where: achievementWhere,
        orderBy: [{ achievedAt: "desc" }, { id: "desc" }],
        take: pageSize,
      }),
      prisma.achievement.count({
        where: { ...achievementWhere, approvalStatus: "APPROVED" },
      }),
    ]);

  let totalApprovedPoints = 0;
  let totalPendingPoints = 0;
  let pendingCount = 0;
  for (const row of txAggregates) {
    if (row.status === "APPROVED") {
      totalApprovedPoints = row._sum.amount ?? 0;
    } else if (row.status === "PENDING") {
      totalPendingPoints = row._sum.amount ?? 0;
      pendingCount = row._count._all;
    }
  }

  const memberMap = new Map(members.map((m) => [m.id, m]));
  const pagination = buildPaginationMeta(totalTransactions, page, pageSize);

  return {
    stats: {
      totalApprovedPoints,
      totalPendingPoints,
      pendingCount,
      approvedAchievements,
    },
    pagination,
    transactions: transactions.map((t) => ({
      ...t,
      member: memberMap.get(t.memberId) ?? null,
    })),
    ranks,
    achievements: achievements.map((a) => ({
      ...a,
      member: a.memberId ? (memberMap.get(a.memberId) ?? null) : null,
    })),
    members,
  };
}

export async function getMemberOwnPointsData(actor: AuthPrincipal) {
  assertPermission(actor, PERMISSIONS.POINTS_VIEW, { ownerUserId: actor.userId });

  const prisma = getPrismaClient();
  const member = await prisma.member.findUnique({ where: { userId: actor.userId } });
  if (!member) {
    return {
      member: null,
      approvedBalance: 0,
      pendingBalance: 0,
      currentRank: null,
      transactions: [],
      achievements: [],
    };
  }

  const [transactions, currentRank, achievements] = await Promise.all([
    prisma.pointTransaction.findMany({
      where: { memberId: member.id },
      orderBy: { createdAt: "desc" },
    }),
    prisma.memberRankHistory.findFirst({
      where: { memberId: member.id, endedAt: null },
      orderBy: { startedAt: "desc" },
    }),
    prisma.achievement.findMany({
      where: { memberId: member.id },
      orderBy: { achievedAt: "desc" },
    }),
  ]);

  const { approvedBalance, pendingBalance } = computePointsBalances(transactions);

  return {
    member,
    approvedBalance,
    pendingBalance,
    currentRank,
    transactions,
    achievements,
  };
}

const fetchPublicApprovedAchievementsCached = createPublicCachedQuery(
  async () => {
    const prisma = getPrismaClient();
    return prisma.achievement.findMany({
      where: { approvalStatus: "APPROVED", isPublic: true },
      orderBy: [{ achievedAt: "desc" }, { id: "desc" }],
      select: {
        id: true,
        titleEn: true,
        titleAr: true,
        descriptionEn: true,
        descriptionAr: true,
        category: true,
        achievedAt: true,
        evidenceUrl: true,
      },
      take: 50,
    });
  },
  ["public-approved-achievements"],
  { tags: [CACHE_TAGS.PUBLIC_ACHIEVEMENTS], revalidate: 120 },
);

export async function getPublicApprovedAchievementsFromDb() {
  try {
    return await fetchPublicApprovedAchievementsCached();
  } catch {
    return [];
  }
}

import "server-only";
import {
  AuditResult,
  type LeadershipPosition,
  type MembershipStatus,
  type Prisma,
} from "@/generated/prisma/client";
import { AuthorizationError, ConflictError, NotFoundError, ValidationError } from "@/lib/errors";
import { getPrismaClient } from "@/lib/prisma";
import { recordAuditEvent } from "@/modules/audit";
import { assertPermission, hasPermission, PERMISSIONS, type AuthPrincipal } from "@/modules/rbac";
import {
  changeMemberStatusSchema,
  createMemberSchema,
  transferCommitteeSchema,
  updateMemberSchema,
  type ChangeMemberStatusInput,
  type CreateMemberInput,
  type TransferCommitteeInput,
  type UpdateMemberInput,
} from "../schemas/member.schema";
import { assertEligibleForActiveCommittee, canAccessMemberProfile } from "./org-rules";

export interface MemberListQuery {
  search?: string;
  committeeSlug?: string;
  status?: MembershipStatus | "ALL";
  position?: LeadershipPosition | "MEMBER_ONLY" | "ALL";
  page?: number;
  pageSize?: number;
}

export interface MemberListItem {
  id: string;
  memberCode: string;
  fullNameEn: string;
  fullNameAr: string;
  username: string | null;
  status: MembershipStatus;
  joinedAt: Date;
  activeCommittee: {
    id: string;
    slug: string;
    code: string;
    nameEn: string;
    nameAr: string;
  } | null;
  activeLeadership: { position: LeadershipPosition; committeeCode: string | null }[];
}

export interface MemberListResult {
  items: MemberListItem[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
  summary: {
    active: number;
    inactive: number;
    alumni: number;
  };
}

export async function listMembers(
  actor: AuthPrincipal,
  query: MemberListQuery,
): Promise<MemberListResult> {
  const canViewAll = hasPermission(actor, PERMISSIONS.MEMBERS_PROFILE_VIEW_ALL);
  const canViewCommittee = hasPermission(actor, PERMISSIONS.MEMBERS_PROFILE_VIEW_COMMITTEE);

  if (!canViewAll && !canViewCommittee) {
    throw new AuthorizationError("You do not have permission to view member listings.");
  }

  const pageSize = Math.min(Math.max(query.pageSize ?? 20, 5), 100);
  const page = Math.max(query.page ?? 1, 1);
  const skip = (page - 1) * pageSize;

  const where: Prisma.MemberWhereInput = {};

  if (!canViewAll && actor.assignedCommitteeId) {
    where.committeeMemberships = {
      some: { committeeId: actor.assignedCommitteeId, endedAt: null },
    };
  }

  if (query.status && query.status !== "ALL") {
    where.status = query.status;
  }

  if (query.committeeSlug && query.committeeSlug !== "ALL") {
    where.committeeMemberships = {
      some: { endedAt: null, committee: { slug: query.committeeSlug } },
    };
  }

  if (query.position && query.position !== "ALL") {
    if (query.position === "MEMBER_ONLY") {
      where.leadershipAssignments = { none: { endedAt: null } };
    } else {
      where.leadershipAssignments = { some: { endedAt: null, position: query.position } };
    }
  }

  if (query.search && query.search.trim().length > 0) {
    const q = query.search.trim();
    where.OR = [
      { fullNameEn: { contains: q, mode: "insensitive" } },
      { fullNameAr: { contains: q, mode: "insensitive" } },
      { memberCode: { contains: q, mode: "insensitive" } },
      { user: { username: { contains: q, mode: "insensitive" } } },
    ];
  }

  const prisma = getPrismaClient();
  const [totalCount, rows, activeCount, inactiveCount, alumniCount] = await Promise.all([
    prisma.member.count({ where }),
    prisma.member.findMany({
      where,
      orderBy: [{ status: "asc" }, { joinedAt: "desc" }],
      skip,
      take: pageSize,
      include: {
        user: { select: { username: true } },
        committeeMemberships: {
          where: { endedAt: null },
          include: {
            committee: {
              select: { id: true, slug: true, code: true, nameEn: true, nameAr: true },
            },
          },
          take: 1,
        },
        leadershipAssignments: {
          where: { endedAt: null },
          include: {
            committee: { select: { code: true } },
          },
        },
      },
    }),
    prisma.member.count({ where: { status: "ACTIVE" } }),
    prisma.member.count({ where: { status: "INACTIVE" } }),
    prisma.member.count({ where: { status: "ALUMNI" } }),
  ]);

  return {
    items: rows.map((row) => ({
      id: row.id,
      memberCode: row.memberCode,
      fullNameEn: row.fullNameEn,
      fullNameAr: row.fullNameAr,
      username: row.user?.username ?? null,
      status: row.status,
      joinedAt: row.joinedAt,
      activeCommittee: row.committeeMemberships[0]?.committee ?? null,
      activeLeadership: row.leadershipAssignments.map((l) => ({
        position: l.position,
        committeeCode: l.committee?.code ?? null,
      })),
    })),
    totalCount,
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil(totalCount / pageSize)),
    summary: {
      active: activeCount,
      inactive: inactiveCount,
      alumni: alumniCount,
    },
  };
}

export async function getMemberProfileById(actor: AuthPrincipal, memberId: string) {
  const prisma = getPrismaClient();
  const member = await prisma.member.findUnique({
    where: { id: memberId },
    include: {
      user: { select: { id: true, username: true, status: true } },
      committeeMemberships: {
        orderBy: { startedAt: "desc" },
        include: {
          committee: { select: { id: true, slug: true, code: true, nameEn: true, nameAr: true } },
        },
      },
      leadershipAssignments: {
        orderBy: { startedAt: "desc" },
        include: {
          committee: { select: { id: true, slug: true, code: true, nameEn: true, nameAr: true } },
        },
      },
      statusHistory: {
        orderBy: { createdAt: "desc" },
      },
    },
  });

  if (!member) {
    throw new NotFoundError("Member record not found.");
  }

  const activeMembership = member.committeeMemberships.find((m) => m.endedAt === null) ?? null;

  if (
    !canAccessMemberProfile(actor, {
      userId: member.userId,
      activeCommitteeId: activeMembership?.committeeId ?? null,
    })
  ) {
    throw new AuthorizationError("You do not have permission to view this private member profile.");
  }

  return {
    ...member,
    activeCommittee: activeMembership?.committee ?? null,
    activeLeadership: member.leadershipAssignments.filter((l) => l.endedAt === null),
  };
}

export async function createMemberRecord(
  actor: AuthPrincipal,
  rawInput: CreateMemberInput,
  meta: { ipAddress?: string | null; userAgent?: string | null },
) {
  assertPermission(actor, PERMISSIONS.MEMBERS_RECORD_CREATE);

  const parsed = createMemberSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError(parsed.error.issues[0]?.message ?? "Invalid member input.");
  }

  const data = parsed.data;
  const committeeId = data.committeeId && data.committeeId.length > 0 ? data.committeeId : null;

  if (committeeId && data.status !== "ACTIVE") {
    throw new ConflictError("Inactive or Alumni members cannot be assigned an active committee.");
  }

  const prisma = getPrismaClient();
  const existing = await prisma.member.findUnique({ where: { memberCode: data.memberCode } });
  if (existing) {
    throw new ConflictError(`Member ID ${data.memberCode} already exists.`);
  }

  const created = await prisma.$transaction(async (tx) => {
    const member = await tx.member.create({
      data: {
        memberCode: data.memberCode,
        fullNameEn: data.fullNameEn,
        fullNameAr: data.fullNameAr,
        phone: data.phone || null,
        universityId: data.universityId || null,
        status: data.status,
      },
    });

    await tx.membershipStatusHistory.create({
      data: {
        memberId: member.id,
        previousStatus: null,
        newStatus: data.status,
        changedById: actor.userId,
        reason: "Initial member record creation",
      },
    });

    if (committeeId) {
      await tx.committeeMembership.create({
        data: {
          memberId: member.id,
          committeeId,
          assignedById: actor.userId,
          reason: "Initial committee assignment",
        },
      });
    }

    return member;
  });

  await recordAuditEvent({
    actorUserId: actor.userId,
    action: "MEMBER_CREATED",
    targetType: "Member",
    targetId: created.id,
    result: AuditResult.SUCCESS,
    ipAddress: meta.ipAddress ?? null,
    userAgent: meta.userAgent ?? null,
    metadata: { memberCode: created.memberCode, status: created.status, committeeId },
  });

  return created;
}

export async function updateMemberRecord(
  actor: AuthPrincipal,
  memberId: string,
  rawInput: UpdateMemberInput,
  meta: { ipAddress?: string | null; userAgent?: string | null },
) {
  assertPermission(actor, PERMISSIONS.MEMBERS_RECORD_UPDATE);

  const parsed = updateMemberSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError(parsed.error.issues[0]?.message ?? "Invalid member details.");
  }

  const prisma = getPrismaClient();
  const updated = await prisma.member.update({
    where: { id: memberId },
    data: {
      fullNameEn: parsed.data.fullNameEn,
      fullNameAr: parsed.data.fullNameAr,
      phone: parsed.data.phone || null,
      universityId: parsed.data.universityId || null,
    },
  });

  await recordAuditEvent({
    actorUserId: actor.userId,
    action: "MEMBER_UPDATED",
    targetType: "Member",
    targetId: memberId,
    result: AuditResult.SUCCESS,
    ipAddress: meta.ipAddress ?? null,
    userAgent: meta.userAgent ?? null,
  });

  return updated;
}

/**
 * Transactional committee transfer preserving full historical accuracy.
 * Never deletes previous committee assignments.
 */
export async function transferMemberCommittee(
  actor: AuthPrincipal,
  rawInput: TransferCommitteeInput,
  meta: { ipAddress?: string | null; userAgent?: string | null },
) {
  assertPermission(actor, PERMISSIONS.MEMBERS_RECORD_UPDATE);

  const parsed = transferCommitteeSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError(parsed.error.issues[0]?.message ?? "Invalid transfer request.");
  }

  const { memberId, targetCommitteeId, reason } = parsed.data;
  const prisma = getPrismaClient();

  const [member, committee] = await Promise.all([
    prisma.member.findUnique({
      where: { id: memberId },
      include: {
        committeeMemberships: { where: { endedAt: null } },
      },
    }),
    prisma.committee.findUnique({ where: { id: targetCommitteeId } }),
  ]);

  if (!member) throw new NotFoundError("Member not found.");
  if (!committee) throw new NotFoundError("Target committee not found.");

  assertEligibleForActiveCommittee(member.status);

  const currentActive = member.committeeMemberships[0] ?? null;
  if (currentActive?.committeeId === targetCommitteeId) {
    throw new ConflictError("Member is already an active member of this committee.");
  }

  const now = new Date();
  await prisma.$transaction(async (tx) => {
    // 1. Preserve & end any active committee assignment
    if (currentActive) {
      await tx.committeeMembership.update({
        where: { id: currentActive.id },
        data: { endedAt: now },
      });

      // Also end any committee-specific leadership tied to the previous committee
      await tx.leadershipAssignment.updateMany({
        where: {
          memberId,
          committeeId: currentActive.committeeId,
          endedAt: null,
        },
        data: { endedAt: now },
      });
    }

    // 2. Create the new active committee assignment
    await tx.committeeMembership.create({
      data: {
        memberId,
        committeeId: targetCommitteeId,
        startedAt: now,
        assignedById: actor.userId,
        reason: reason || "Committee transfer",
      },
    });
  });

  await recordAuditEvent({
    actorUserId: actor.userId,
    action: "MEMBER_COMMITTEE_TRANSFERRED",
    targetType: "Member",
    targetId: memberId,
    result: AuditResult.SUCCESS,
    ipAddress: meta.ipAddress ?? null,
    userAgent: meta.userAgent ?? null,
    metadata: {
      previousCommitteeId: currentActive?.committeeId ?? null,
      targetCommitteeId,
      targetCommitteeSlug: committee.slug,
    },
  });
}

/**
 * Membership lifecycle transition (ACTIVE / INACTIVE / ALUMNI).
 * Transitioning to INACTIVE or ALUMNI ends active committee & leadership assignments
 * while preserving all historical records (never deletes the member).
 */
export async function changeMemberStatus(
  actor: AuthPrincipal,
  rawInput: ChangeMemberStatusInput,
  meta: { ipAddress?: string | null; userAgent?: string | null },
) {
  assertPermission(actor, PERMISSIONS.MEMBERS_RECORD_UPDATE);

  const parsed = changeMemberStatusSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError(parsed.error.issues[0]?.message ?? "Invalid status change.");
  }

  const { memberId, newStatus, reason } = parsed.data;
  const prisma = getPrismaClient();
  const member = await prisma.member.findUnique({ where: { id: memberId } });
  if (!member) throw new NotFoundError("Member not found.");

  if (member.status === newStatus) {
    return;
  }

  const now = new Date();
  await prisma.$transaction(async (tx) => {
    await tx.member.update({
      where: { id: memberId },
      data: { status: newStatus },
    });

    await tx.membershipStatusHistory.create({
      data: {
        memberId,
        previousStatus: member.status,
        newStatus,
        changedById: actor.userId,
        reason: reason || null,
      },
    });

    if (newStatus !== "ACTIVE") {
      await tx.committeeMembership.updateMany({
        where: { memberId, endedAt: null },
        data: { endedAt: now },
      });

      await tx.leadershipAssignment.updateMany({
        where: { memberId, endedAt: null },
        data: { endedAt: now },
      });
    }
  });

  await recordAuditEvent({
    actorUserId: actor.userId,
    action: "MEMBER_STATUS_CHANGED",
    targetType: "Member",
    targetId: memberId,
    result: AuditResult.SUCCESS,
    ipAddress: meta.ipAddress ?? null,
    userAgent: meta.userAgent ?? null,
    metadata: { previousStatus: member.status, newStatus },
  });
}

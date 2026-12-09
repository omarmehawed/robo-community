import "server-only";
import {
  AccountStatus,
  AuditResult,
  FunctionalRoleKey,
  type MembershipStatus,
  type Prisma,
} from "@/generated/prisma/client";
import { CACHE_TAGS, invalidatePublicCache } from "@/lib/cache/public-cache";
import { AuthorizationError, ConflictError, NotFoundError, ValidationError } from "@/lib/errors";
import { buildPaginationMeta, normalizePagination } from "@/lib/pagination";
import { getPrismaClient } from "@/lib/prisma";
import { recordAuditEvent } from "@/modules/audit";
import {
  assertPermission,
  PERMISSIONS,
  resolveQueryScope,
  type AuthPrincipal,
} from "@/modules/rbac";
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
  position?: FunctionalRoleKey | "MEMBER_ONLY" | "ALL";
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
  activeLeadership: { position: FunctionalRoleKey; committeeCode: string | null }[];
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
  const scope = resolveQueryScope(actor, PERMISSIONS.MEMBERS_DIRECTORY_VIEW);

  const { page, pageSize, skip, take } = normalizePagination({
    page: query.page,
    pageSize: query.pageSize,
  });

  const baseScopeWhere: Prisma.MemberWhereInput = {};
  if (scope.mode === "COMMITTEE") {
    baseScopeWhere.committeeMemberships = {
      some: { committeeId: scope.committeeId, endedAt: null },
    };
  } else if (scope.mode === "OWN") {
    baseScopeWhere.userId = actor.userId;
  }

  const where: Prisma.MemberWhereInput = { ...baseScopeWhere };

  if (query.status && query.status !== "ALL") {
    where.status = query.status;
  }

  // Only GLOBAL-scoped actors may filter by an arbitrary committeeSlug; COMMITTEE-scoped actors stay locked to their committee
  if (scope.mode === "GLOBAL" && query.committeeSlug && query.committeeSlug !== "ALL") {
    where.committeeMemberships = {
      some: { endedAt: null, committee: { slug: query.committeeSlug } },
    };
  }

  if (query.position && query.position !== "ALL") {
    if (query.position === "MEMBER_ONLY") {
      where.functionalRoleAssignments = {
        none: {
          endedAt: null,
          roleKey: {
            in: [
              FunctionalRoleKey.BOARD_HEAD,
              FunctionalRoleKey.BOARD_VICE_HEAD,
              FunctionalRoleKey.COMMITTEE_HEAD,
              FunctionalRoleKey.COMMITTEE_VICE_HEAD,
            ],
          },
        },
      };
    } else {
      where.functionalRoleAssignments = { some: { endedAt: null, roleKey: query.position } };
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
  const [totalCount, rows, statusCounts] = await Promise.all([
    prisma.member.count({ where }),
    prisma.member.findMany({
      where,
      orderBy: [{ status: "asc" }, { joinedAt: "desc" }, { id: "desc" }],
      skip,
      take,
      select: {
        id: true,
        memberCode: true,
        fullNameEn: true,
        fullNameAr: true,
        status: true,
        joinedAt: true,
        user: { select: { username: true } },
        committeeMemberships: {
          where: { endedAt: null },
          select: {
            committee: {
              select: { id: true, slug: true, code: true, nameEn: true, nameAr: true },
            },
          },
          take: 1,
        },
        functionalRoleAssignments: {
          where: { endedAt: null },
          select: {
            roleKey: true,
            committee: { select: { code: true } },
          },
        },
      },
    }),
    prisma.member.groupBy({
      by: ["status"],
      where: baseScopeWhere,
      _count: { _all: true },
    }),
  ]);

  let activeCount = 0;
  let inactiveCount = 0;
  let alumniCount = 0;
  for (const row of statusCounts) {
    if (row.status === "ACTIVE") activeCount = row._count._all;
    else if (row.status === "INACTIVE") inactiveCount = row._count._all;
    else if (row.status === "ALUMNI") alumniCount = row._count._all;
  }

  const meta = buildPaginationMeta(totalCount, page, pageSize);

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
      activeLeadership: row.functionalRoleAssignments.map((l) => ({
        position: l.roleKey,
        committeeCode: l.committee?.code ?? null,
      })),
    })),
    totalCount: meta.totalCount,
    page: meta.page,
    pageSize: meta.pageSize,
    totalPages: meta.totalPages,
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
      functionalRoleAssignments: {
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

  const mappedAssignments = member.functionalRoleAssignments.map((a) => ({
    ...a,
    position: a.roleKey,
  }));

  return {
    ...member,
    leadershipAssignments: mappedAssignments,
    activeCommittee: activeMembership?.committee ?? null,
    activeLeadership: mappedAssignments.filter((l) => l.endedAt === null),
  };
}

export async function createMemberRecord(
  actor: AuthPrincipal,
  rawInput: CreateMemberInput,
  meta: { ipAddress?: string | null; userAgent?: string | null },
) {
  assertPermission(actor, PERMISSIONS.MEMBERS_CREATE);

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
  const [existing, committeeMemberRole] = await Promise.all([
    prisma.member.findUnique({ where: { memberCode: data.memberCode } }),
    prisma.functionalRole.findUnique({ where: { key: FunctionalRoleKey.COMMITTEE_MEMBER } }),
  ]);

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

      if (data.status === "ACTIVE" && committeeMemberRole) {
        await tx.functionalRoleAssignment.create({
          data: {
            memberId: member.id,
            functionalRoleId: committeeMemberRole.id,
            roleKey: FunctionalRoleKey.COMMITTEE_MEMBER,
            committeeId,
            assignedById: actor.userId,
            notes: "Initial committee member functional role",
          },
        });
      }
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

/**
 * Adds an existing platform User as a Member & assigns them to a Committee
 * (or updates/transfers their existing Member record if one already exists).
 */
export async function assignMemberFromUser(
  actor: AuthPrincipal,
  input: {
    userId: string;
    committeeId?: string;
    status?: "ACTIVE" | "INACTIVE" | "ALUMNI";
  },
  meta: { ipAddress?: string | null; userAgent?: string | null },
) {
  assertPermission(actor, PERMISSIONS.MEMBERS_CREATE);

  const userId = input.userId.trim();
  if (!userId) {
    throw new ValidationError("Please search and select an existing user via @ mention.");
  }

  const committeeId = input.committeeId?.trim() || null;
  const status = input.status ?? "ACTIVE";
  if (committeeId && status !== "ACTIVE") {
    throw new ConflictError("Inactive or Alumni members cannot be assigned an active committee.");
  }

  const prisma = getPrismaClient();
  const [user, existingMember, committeeMemberRole] = await Promise.all([
    prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        username: true,
        displayName: true,
        phone: true,
        academicId: true,
      },
    }),
    prisma.member.findUnique({
      where: { userId },
      include: { committeeMemberships: { where: { endedAt: null }, take: 1 } },
    }),
    prisma.functionalRole.findUnique({ where: { key: FunctionalRoleKey.COMMITTEE_MEMBER } }),
  ]);

  if (!user) {
    throw new NotFoundError("Selected user not found.");
  }

  const now = new Date();
  const result = await prisma.$transaction(async (tx) => {
    let member = existingMember;
    if (!member) {
      const code = `ROBO-${user.username.slice(0, 8).toUpperCase()}-${Math.floor(100 + Math.random() * 900)}`;
      const created = await tx.member.create({
        data: {
          userId: user.id,
          memberCode: code.slice(0, 32),
          fullNameEn: user.displayName,
          fullNameAr: user.displayName,
          phone: user.phone ?? null,
          universityId: user.academicId ?? null,
          status,
        },
        include: { committeeMemberships: { where: { endedAt: null }, take: 1 } },
      });
      await tx.membershipStatusHistory.create({
        data: {
          memberId: created.id,
          previousStatus: null,
          newStatus: status,
          changedById: actor.userId,
          reason: "Added to community from Users directory",
        },
      });
      member = created;
    } else if (member.status !== status) {
      await tx.member.update({ where: { id: member.id }, data: { status } });
      await tx.membershipStatusHistory.create({
        data: {
          memberId: member.id,
          previousStatus: member.status,
          newStatus: status,
          changedById: actor.userId,
          reason: "Updated membership status during community assignment",
        },
      });
    }

    if (committeeId) {
      const currentCommitteeId = member.committeeMemberships[0]?.committeeId ?? null;
      if (currentCommitteeId !== committeeId) {
        if (currentCommitteeId) {
          await tx.committeeMembership.updateMany({
            where: { memberId: member.id, endedAt: null },
            data: { endedAt: now, reason: "Reassigned via @ mention" },
          });
        }
        await tx.committeeMembership.create({
          data: {
            memberId: member.id,
            committeeId,
            assignedById: actor.userId,
            reason: "Assigned via @ mention from Users",
          },
        });
      }

      if (status === "ACTIVE" && committeeMemberRole) {
        const activeRole = await tx.functionalRoleAssignment.findFirst({
          where: { memberId: member.id, endedAt: null },
          select: { id: true },
        });
        if (!activeRole) {
          await tx.functionalRoleAssignment.create({
            data: {
              memberId: member.id,
              userId: user.id,
              functionalRoleId: committeeMemberRole.id,
              roleKey: FunctionalRoleKey.COMMITTEE_MEMBER,
              committeeId,
              assignedById: actor.userId,
              notes: "Assigned as committee member via @ mention",
            },
          });
        }
      }
    }

    return member;
  });

  await recordAuditEvent({
    actorUserId: actor.userId,
    action: existingMember ? "MEMBER_UPDATED" : "MEMBER_CREATED",
    targetType: "Member",
    targetId: result.id,
    result: AuditResult.SUCCESS,
    ipAddress: meta.ipAddress ?? null,
    userAgent: meta.userAgent ?? null,
    metadata: { userId: user.id, committeeId, status },
  });

  return result;
}

export async function updateMemberRecord(
  actor: AuthPrincipal,
  memberId: string,
  rawInput: UpdateMemberInput,
  meta: { ipAddress?: string | null; userAgent?: string | null },
) {
  const prisma = getPrismaClient();
  const target = await prisma.member.findUnique({
    where: { id: memberId },
    include: { committeeMemberships: { where: { endedAt: null }, take: 1 } },
  });
  if (!target) throw new NotFoundError("Member not found.");

  assertPermission(actor, PERMISSIONS.MEMBERS_UPDATE, {
    ...(target.committeeMemberships[0]?.committeeId
      ? { committeeId: target.committeeMemberships[0].committeeId }
      : {}),
  });

  const parsed = updateMemberSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError(parsed.error.issues[0]?.message ?? "Invalid member details.");
  }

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
 * Closes previous committee membership & committee-bound FunctionalRoleAssignment,
 * then assigns COMMITTEE_MEMBER on the new committee (Board roles stay untouched).
 */
export async function transferMemberCommittee(
  actor: AuthPrincipal,
  rawInput: TransferCommitteeInput,
  meta: { ipAddress?: string | null; userAgent?: string | null },
) {
  assertPermission(actor, PERMISSIONS.MEMBERS_COMMITTEE_TRANSFER);

  const parsed = transferCommitteeSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError(parsed.error.issues[0]?.message ?? "Invalid transfer request.");
  }

  const { memberId, targetCommitteeId, reason } = parsed.data;
  const prisma = getPrismaClient();

  const [member, committee, committeeMemberRole] = await Promise.all([
    prisma.member.findUnique({
      where: { id: memberId },
      include: {
        committeeMemberships: { where: { endedAt: null } },
        functionalRoleAssignments: { where: { endedAt: null } },
      },
    }),
    prisma.committee.findUnique({ where: { id: targetCommitteeId } }),
    prisma.functionalRole.findUnique({ where: { key: FunctionalRoleKey.COMMITTEE_MEMBER } }),
  ]);

  if (!member) throw new NotFoundError("Member not found.");
  if (!committee) throw new NotFoundError("Target committee not found.");

  assertEligibleForActiveCommittee(member.status);

  const currentActive = member.committeeMemberships[0] ?? null;
  if (currentActive?.committeeId === targetCommitteeId) {
    throw new ConflictError("Member is already an active member of this committee.");
  }

  const activeBoardRole = member.functionalRoleAssignments.find(
    (a) =>
      a.roleKey === FunctionalRoleKey.BOARD_HEAD || a.roleKey === FunctionalRoleKey.BOARD_VICE_HEAD,
  );

  const now = new Date();
  await prisma.$transaction(async (tx) => {
    // 1. Preserve & end any active committee assignment
    if (currentActive) {
      await tx.committeeMembership.update({
        where: { id: currentActive.id },
        data: { endedAt: now },
      });
    }

    // 2. End any committee-bound functional role (Head, Vice Head, Member)
    await tx.functionalRoleAssignment.updateMany({
      where: {
        memberId,
        endedAt: null,
        roleKey: {
          in: [
            FunctionalRoleKey.COMMITTEE_HEAD,
            FunctionalRoleKey.COMMITTEE_VICE_HEAD,
            FunctionalRoleKey.COMMITTEE_MEMBER,
          ],
        },
      },
      data: { endedAt: now },
    });

    // 3. Create the new active committee assignment
    await tx.committeeMembership.create({
      data: {
        memberId,
        committeeId: targetCommitteeId,
        startedAt: now,
        assignedById: actor.userId,
        reason: reason || "Committee transfer",
      },
    });

    // 4. Assign COMMITTEE_MEMBER on the target committee unless member holds a community-wide Board role
    if (!activeBoardRole && committeeMemberRole) {
      await tx.functionalRoleAssignment.create({
        data: {
          memberId,
          userId: member.userId,
          functionalRoleId: committeeMemberRole.id,
          roleKey: FunctionalRoleKey.COMMITTEE_MEMBER,
          committeeId: targetCommitteeId,
          startedAt: now,
          assignedById: actor.userId,
          notes: "Assigned Committee Member upon committee transfer",
        },
      });
    }
  });

  invalidatePublicCache(CACHE_TAGS.PUBLIC_LEADERSHIP);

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
 * Transactional MembershipStatus lifecycle transitions (ACTIVE / INACTIVE / ALUMNI):
 * - ACTIVE -> INACTIVE: freezes linked User account (AccountStatus.FROZEN), revokes all active
 *   sessions, closes active committee & functional role assignments, preserves all history & overrides.
 * - ACTIVE -> ALUMNI: keeps User account ACTIVE (historical OWN read-only access), closes active
 *   committee & functional role assignments, preserves all history.
 * - INACTIVE -> ACTIVE: restores AccountStatus.ACTIVE (if FROZEN), clears stale active external
 *   overrides for admin re-validation, and does NOT auto-restore old committee/role assignments.
 */
export async function changeMemberStatus(
  actor: AuthPrincipal,
  rawInput: ChangeMemberStatusInput,
  meta: { ipAddress?: string | null; userAgent?: string | null },
) {
  assertPermission(actor, PERMISSIONS.MEMBERS_STATUS_UPDATE);

  const parsed = changeMemberStatusSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError(parsed.error.issues[0]?.message ?? "Invalid status change.");
  }

  const { memberId, newStatus, reason } = parsed.data;
  const prisma = getPrismaClient();
  const member = await prisma.member.findUnique({
    where: { id: memberId },
    include: { user: { select: { id: true, status: true } } },
  });
  if (!member) throw new NotFoundError("Member not found.");

  if (member.status === newStatus) {
    return;
  }

  const now = new Date();
  let sessionsRevoked = 0;
  let newAccountStatus: AccountStatus | null = null;
  let clearedOverrides = 0;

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

    if (newStatus === "INACTIVE") {
      await tx.committeeMembership.updateMany({
        where: { memberId, endedAt: null },
        data: { endedAt: now },
      });

      await tx.functionalRoleAssignment.updateMany({
        where: { memberId, endedAt: null },
        data: { endedAt: now },
      });

      if (member.user) {
        newAccountStatus = AccountStatus.FROZEN;
        await tx.user.update({
          where: { id: member.user.id },
          data: { status: AccountStatus.FROZEN },
        });

        const revoked = await tx.session.updateMany({
          where: { userId: member.user.id, revokedAt: null },
          data: { revokedAt: now },
        });
        sessionsRevoked = revoked.count;
      }
    } else if (newStatus === "ALUMNI") {
      await tx.committeeMembership.updateMany({
        where: { memberId, endedAt: null },
        data: { endedAt: now },
      });

      await tx.functionalRoleAssignment.updateMany({
        where: { memberId, endedAt: null },
        data: { endedAt: now },
      });

      // Alumni retain ACTIVE login access if they were previously FROZEN/ACTIVE
      if (member.user && member.user.status === AccountStatus.FROZEN) {
        newAccountStatus = AccountStatus.ACTIVE;
        await tx.user.update({
          where: { id: member.user.id },
          data: { status: AccountStatus.ACTIVE },
        });
      }
    } else if (newStatus === "ACTIVE") {
      if (member.user && member.user.status === AccountStatus.FROZEN) {
        newAccountStatus = AccountStatus.ACTIVE;
        await tx.user.update({
          where: { id: member.user.id },
          data: { status: AccountStatus.ACTIVE },
        });

        // Do not silently reactivate old external overrides; require explicit admin re-validation
        const revokedOverrides = await tx.userPermissionOverride.updateMany({
          where: { userId: member.user.id, revokedAt: null },
          data: {
            revokedAt: now,
            revokedById: actor.userId,
            revokedReason: "Cleared upon member reactivation for administrative re-validation",
          },
        });
        clearedOverrides = revokedOverrides.count;
      }
    }
  });

  invalidatePublicCache(CACHE_TAGS.PUBLIC_LEADERSHIP);

  await recordAuditEvent({
    actorUserId: actor.userId,
    action: "MEMBER_STATUS_CHANGED",
    targetType: "Member",
    targetId: memberId,
    result: AuditResult.SUCCESS,
    ipAddress: meta.ipAddress ?? null,
    userAgent: meta.userAgent ?? null,
    metadata: {
      previousStatus: member.status,
      newStatus,
      accountStatusTransition: newAccountStatus,
      sessionsRevoked,
      clearedOverrides,
    },
  });
}

import "server-only";
import { AuditResult, FunctionalRoleKey } from "@/generated/prisma/client";
import {
  CACHE_TAGS,
  createPublicCachedQuery,
  invalidatePublicCache,
} from "@/lib/cache/public-cache";
import { NotFoundError, ValidationError } from "@/lib/errors";
import { getPrismaClient } from "@/lib/prisma";
import { recordAuditEvent } from "@/modules/audit";
import {
  assertPermission,
  PERMISSIONS,
  resolveQueryScope,
  type AuthPrincipal,
} from "@/modules/rbac";
import { assignLeadershipSchema, type AssignLeadershipInput } from "../schemas/member.schema";
import { assertEligibleForLeadership } from "./org-rules";

const LEADERSHIP_ROLE_KEYS: FunctionalRoleKey[] = [
  FunctionalRoleKey.BOARD_HEAD,
  FunctionalRoleKey.BOARD_VICE_HEAD,
  FunctionalRoleKey.COMMITTEE_HEAD,
  FunctionalRoleKey.COMMITTEE_VICE_HEAD,
];

export async function getLeadershipOverview(actor: AuthPrincipal) {
  const scope = resolveQueryScope(actor, PERMISSIONS.LEADERSHIP_VIEW);

  const prisma = getPrismaClient();
  const [activeAssignments, history, committees, activeMembers] = await Promise.all([
    prisma.functionalRoleAssignment.findMany({
      where: {
        endedAt: null,
        member: { status: "ACTIVE" },
        roleKey: { in: LEADERSHIP_ROLE_KEYS },
        ...(scope.mode === "COMMITTEE"
          ? {
              OR: [
                {
                  roleKey: {
                    in: [FunctionalRoleKey.BOARD_HEAD, FunctionalRoleKey.BOARD_VICE_HEAD],
                  },
                },
                { committeeId: scope.committeeId },
              ],
            }
          : {}),
      },
      include: {
        member: { select: { id: true, memberCode: true, fullNameEn: true, fullNameAr: true } },
        committee: { select: { id: true, slug: true, code: true, nameEn: true, nameAr: true } },
      },
      orderBy: { roleKey: "asc" },
    }),
    prisma.functionalRoleAssignment.findMany({
      where: {
        endedAt: { not: null },
        roleKey: { in: LEADERSHIP_ROLE_KEYS },
        ...(scope.mode === "COMMITTEE" ? { committeeId: scope.committeeId } : {}),
      },
      include: {
        member: { select: { id: true, memberCode: true, fullNameEn: true, fullNameAr: true } },
        committee: { select: { id: true, code: true, nameEn: true, nameAr: true } },
      },
      orderBy: { endedAt: "desc" },
      take: 25,
    }),
    prisma.committee.findMany({
      where: scope.mode === "COMMITTEE" ? { id: scope.committeeId } : {},
      orderBy: { code: "asc" },
      select: { id: true, slug: true, code: true, nameEn: true, nameAr: true },
    }),
    prisma.member.findMany({
      where: {
        status: "ACTIVE",
        ...(scope.mode === "COMMITTEE"
          ? { committeeMemberships: { some: { endedAt: null, committeeId: scope.committeeId } } }
          : {}),
      },
      orderBy: { fullNameEn: "asc" },
      select: {
        id: true,
        memberCode: true,
        fullNameEn: true,
        fullNameAr: true,
        committeeMemberships: {
          where: { endedAt: null },
          select: { committeeId: true, committee: { select: { code: true } } },
          take: 1,
        },
      },
    }),
  ]);

  const mapRow = <T extends { roleKey: FunctionalRoleKey }>(row: T) => ({
    ...row,
    position: row.roleKey,
  });

  return {
    board: activeAssignments
      .filter(
        (a) =>
          a.roleKey === FunctionalRoleKey.BOARD_HEAD ||
          a.roleKey === FunctionalRoleKey.BOARD_VICE_HEAD,
      )
      .map(mapRow),
    committeeLeadership: activeAssignments
      .filter(
        (a) =>
          a.roleKey === FunctionalRoleKey.COMMITTEE_HEAD ||
          a.roleKey === FunctionalRoleKey.COMMITTEE_VICE_HEAD,
      )
      .map(mapRow),
    history: history.map(mapRow),
    committees,
    activeMembers: activeMembers.map((m) => ({
      id: m.id,
      memberCode: m.memberCode,
      fullNameEn: m.fullNameEn,
      fullNameAr: m.fullNameAr,
      activeCommitteeId: m.committeeMemberships[0]?.committeeId ?? null,
      activeCommitteeCode: m.committeeMemberships[0]?.committee.code ?? null,
    })),
  };
}

export async function assignLeadershipRole(
  actor: AuthPrincipal,
  rawInput: AssignLeadershipInput,
  meta: { ipAddress?: string | null; userAgent?: string | null },
) {
  const parsed = assignLeadershipSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError(parsed.error.issues[0]?.message ?? "Invalid leadership assignment.");
  }

  const { memberId, position, notes } = parsed.data;
  const targetCommitteeId =
    parsed.data.committeeId && parsed.data.committeeId.length > 0 ? parsed.data.committeeId : null;

  const isBoardRole = position === "BOARD_HEAD" || position === "BOARD_VICE_HEAD";
  if (isBoardRole) {
    assertPermission(actor, PERMISSIONS.LEADERSHIP_ASSIGN_BOARD);
  } else {
    assertPermission(actor, PERMISSIONS.LEADERSHIP_ASSIGN_COMMITTEE, {
      ...(targetCommitteeId ? { committeeId: targetCommitteeId } : {}),
    });
  }

  const prisma = getPrismaClient();
  const [member, functionalRole, committeeMemberRole] = await Promise.all([
    prisma.member.findUnique({
      where: { id: memberId },
      include: {
        committeeMemberships: { where: { endedAt: null }, take: 1 },
      },
    }),
    prisma.functionalRole.findUnique({ where: { key: position as FunctionalRoleKey } }),
    prisma.functionalRole.findUnique({ where: { key: FunctionalRoleKey.COMMITTEE_MEMBER } }),
  ]);

  if (!member) throw new NotFoundError("Member not found.");
  if (!functionalRole) throw new NotFoundError(`Functional role ${position} is not seeded.`);

  assertEligibleForLeadership({
    memberStatus: member.status,
    activeCommitteeId: member.committeeMemberships[0]?.committeeId ?? null,
    position,
    targetCommitteeId,
  });

  const now = new Date();
  await prisma.$transaction(async (tx) => {
    // 1. If single-occupant role, end any previous active occupant's assignment
    if (functionalRole.isSingleOccupant) {
      const prevOccupants = await tx.functionalRoleAssignment.findMany({
        where: {
          roleKey: position as FunctionalRoleKey,
          committeeId: targetCommitteeId,
          endedAt: null,
          memberId: { not: memberId },
        },
        select: { id: true, memberId: true, userId: true, committeeId: true },
      });

      if (prevOccupants.length > 0) {
        await tx.functionalRoleAssignment.updateMany({
          where: { id: { in: prevOccupants.map((p) => p.id) } },
          data: { endedAt: now },
        });

        // Demote displaced committee leader back to COMMITTEE_MEMBER on their committee
        if (!isBoardRole && committeeMemberRole) {
          for (const prev of prevOccupants) {
            if (prev.committeeId) {
              await tx.functionalRoleAssignment.create({
                data: {
                  memberId: prev.memberId,
                  userId: prev.userId,
                  functionalRoleId: committeeMemberRole.id,
                  roleKey: FunctionalRoleKey.COMMITTEE_MEMBER,
                  committeeId: prev.committeeId,
                  startedAt: now,
                  assignedById: actor.userId,
                  notes: "Transitioned to Committee Member after leadership rotation",
                },
              });
            }
          }
        }
      }
    }

    // 2. End this member's previous active FunctionalRoleAssignment (strictly 1 active per member)
    await tx.functionalRoleAssignment.updateMany({
      where: {
        memberId,
        endedAt: null,
      },
      data: { endedAt: now },
    });

    // 3. Create the new active FunctionalRoleAssignment
    await tx.functionalRoleAssignment.create({
      data: {
        memberId,
        userId: member.userId,
        functionalRoleId: functionalRole.id,
        roleKey: position as FunctionalRoleKey,
        committeeId: targetCommitteeId,
        startedAt: now,
        assignedById: actor.userId,
        notes: notes || null,
      },
    });
  });

  invalidatePublicCache(CACHE_TAGS.PUBLIC_LEADERSHIP);

  await recordAuditEvent({
    actorUserId: actor.userId,
    action: "LEADERSHIP_ASSIGNED",
    targetType: "Member",
    targetId: memberId,
    result: AuditResult.SUCCESS,
    ipAddress: meta.ipAddress ?? null,
    userAgent: meta.userAgent ?? null,
    metadata: { roleKey: position, committeeId: targetCommitteeId },
  });
}

export async function endLeadershipAssignment(
  actor: AuthPrincipal,
  assignmentId: string,
  meta: { ipAddress?: string | null; userAgent?: string | null },
) {
  const prisma = getPrismaClient();
  const existing = await prisma.functionalRoleAssignment.findUnique({
    where: { id: assignmentId },
    include: {
      member: {
        select: {
          id: true,
          userId: true,
          status: true,
          committeeMemberships: { where: { endedAt: null }, take: 1 },
        },
      },
    },
  });

  if (!existing) throw new NotFoundError("Leadership assignment not found.");

  const isBoardRole =
    existing.roleKey === FunctionalRoleKey.BOARD_HEAD ||
    existing.roleKey === FunctionalRoleKey.BOARD_VICE_HEAD;
  if (isBoardRole) {
    assertPermission(actor, PERMISSIONS.LEADERSHIP_ASSIGN_BOARD);
  } else {
    assertPermission(actor, PERMISSIONS.LEADERSHIP_ASSIGN_COMMITTEE, {
      ...(existing.committeeId ? { committeeId: existing.committeeId } : {}),
    });
  }

  if (!existing.endedAt) {
    const now = new Date();
    const committeeMemberRole = await prisma.functionalRole.findUnique({
      where: { key: FunctionalRoleKey.COMMITTEE_MEMBER },
    });

    await prisma.$transaction(async (tx) => {
      await tx.functionalRoleAssignment.update({
        where: { id: assignmentId },
        data: { endedAt: now },
      });

      // If still ACTIVE and in a committee, fall back cleanly to COMMITTEE_MEMBER
      const activeCommitteeId = existing.member.committeeMemberships[0]?.committeeId ?? null;
      if (
        existing.member.status === "ACTIVE" &&
        activeCommitteeId &&
        committeeMemberRole &&
        existing.roleKey !== FunctionalRoleKey.COMMITTEE_MEMBER
      ) {
        await tx.functionalRoleAssignment.create({
          data: {
            memberId: existing.memberId,
            userId: existing.member.userId,
            functionalRoleId: committeeMemberRole.id,
            roleKey: FunctionalRoleKey.COMMITTEE_MEMBER,
            committeeId: activeCommitteeId,
            startedAt: now,
            assignedById: actor.userId,
            notes: "Returned to Committee Member after leadership ended",
          },
        });
      }
    });

    invalidatePublicCache(CACHE_TAGS.PUBLIC_LEADERSHIP);

    await recordAuditEvent({
      actorUserId: actor.userId,
      action: "LEADERSHIP_ENDED",
      targetType: "FunctionalRoleAssignment",
      targetId: assignmentId,
      result: AuditResult.SUCCESS,
      ipAddress: meta.ipAddress ?? null,
      userAgent: meta.userAgent ?? null,
      metadata: { memberId: existing.memberId, roleKey: existing.roleKey },
    });
  }
}

export interface PublicSafeLeader {
  id: string;
  position: "board_head" | "board_vice_head" | "committee_head" | "committee_vice_head";
  displayName: { en: string; ar: string };
  committeeSlug?: string;
  avatarUrl?: string;
}

/**
 * Public-safe projection for the Public Leadership and Committee pages.
 * NEVER exposes ordinary members, private phone/universityId, or internal admin metadata.
 * Fails gracefully to [] when database is unavailable (e.g., static build without DB).
 */
const fetchPublicApprovedLeadershipCached = createPublicCachedQuery(
  async (): Promise<PublicSafeLeader[]> => {
    const prisma = getPrismaClient();
    const rows = await prisma.functionalRoleAssignment.findMany({
      where: {
        endedAt: null,
        member: { status: "ACTIVE" },
        roleKey: { in: LEADERSHIP_ROLE_KEYS },
      },
      select: {
        id: true,
        roleKey: true,
        member: { select: { fullNameEn: true, fullNameAr: true, avatarUrl: true } },
        committee: { select: { slug: true } },
      },
      orderBy: [{ roleKey: "asc" }, { id: "asc" }],
    });

    return rows.map((row) => ({
      id: row.id,
      position: row.roleKey.toLowerCase() as PublicSafeLeader["position"],
      displayName: {
        en: row.member.fullNameEn,
        ar: row.member.fullNameAr,
      },
      ...(row.committee?.slug ? { committeeSlug: row.committee.slug } : {}),
      ...(row.member.avatarUrl ? { avatarUrl: row.member.avatarUrl } : {}),
    }));
  },
  ["public-approved-leadership"],
  { tags: [CACHE_TAGS.PUBLIC_LEADERSHIP], revalidate: 120 },
);

export async function getPublicApprovedLeadershipFromDb(): Promise<PublicSafeLeader[]> {
  try {
    return await fetchPublicApprovedLeadershipCached();
  } catch {
    return [];
  }
}

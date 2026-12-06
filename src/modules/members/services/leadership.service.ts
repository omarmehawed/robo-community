import "server-only";
import { AuditResult } from "@/generated/prisma/client";
import { NotFoundError, ValidationError } from "@/lib/errors";
import { getPrismaClient } from "@/lib/prisma";
import { recordAuditEvent } from "@/modules/audit";
import { assertPermission, PERMISSIONS, type AuthPrincipal } from "@/modules/rbac";
import { assignLeadershipSchema, type AssignLeadershipInput } from "../schemas/member.schema";
import { assertEligibleForLeadership } from "./org-rules";

export async function getLeadershipOverview(actor: AuthPrincipal) {
  assertPermission(actor, PERMISSIONS.COMMITTEES_RECORD_VIEW_ALL);

  const prisma = getPrismaClient();
  const [activeAssignments, history, committees, activeMembers] = await Promise.all([
    prisma.leadershipAssignment.findMany({
      where: { endedAt: null, member: { status: "ACTIVE" } },
      include: {
        member: { select: { id: true, memberCode: true, fullNameEn: true, fullNameAr: true } },
        committee: { select: { id: true, slug: true, code: true, nameEn: true, nameAr: true } },
      },
      orderBy: { position: "asc" },
    }),
    prisma.leadershipAssignment.findMany({
      where: { endedAt: { not: null } },
      include: {
        member: { select: { id: true, memberCode: true, fullNameEn: true, fullNameAr: true } },
        committee: { select: { id: true, code: true, nameEn: true, nameAr: true } },
      },
      orderBy: { endedAt: "desc" },
      take: 25,
    }),
    prisma.committee.findMany({
      orderBy: { code: "asc" },
      select: { id: true, slug: true, code: true, nameEn: true, nameAr: true },
    }),
    prisma.member.findMany({
      where: { status: "ACTIVE" },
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

  return {
    board: activeAssignments.filter(
      (a) => a.position === "BOARD_HEAD" || a.position === "BOARD_VICE_HEAD",
    ),
    committeeLeadership: activeAssignments.filter(
      (a) => a.position === "COMMITTEE_HEAD" || a.position === "COMMITTEE_VICE_HEAD",
    ),
    history,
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
  assertPermission(actor, PERMISSIONS.LEADERSHIP_ASSIGNMENT_MANAGE);

  const parsed = assignLeadershipSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError(parsed.error.issues[0]?.message ?? "Invalid leadership assignment.");
  }

  const { memberId, position, notes } = parsed.data;
  const targetCommitteeId =
    parsed.data.committeeId && parsed.data.committeeId.length > 0 ? parsed.data.committeeId : null;

  const prisma = getPrismaClient();
  const member = await prisma.member.findUnique({
    where: { id: memberId },
    include: {
      committeeMemberships: { where: { endedAt: null }, take: 1 },
    },
  });

  if (!member) throw new NotFoundError("Member not found.");

  assertEligibleForLeadership({
    memberStatus: member.status,
    activeCommitteeId: member.committeeMemberships[0]?.committeeId ?? null,
    position,
    targetCommitteeId,
  });

  const now = new Date();
  await prisma.$transaction(async (tx) => {
    // End any previous active occupant for this exact leadership slot (preserving history)
    await tx.leadershipAssignment.updateMany({
      where: {
        position,
        committeeId: targetCommitteeId,
        endedAt: null,
      },
      data: { endedAt: now },
    });

    await tx.leadershipAssignment.create({
      data: {
        memberId,
        position,
        committeeId: targetCommitteeId,
        startedAt: now,
        assignedById: actor.userId,
        notes: notes || null,
      },
    });
  });

  await recordAuditEvent({
    actorUserId: actor.userId,
    action: "LEADERSHIP_ASSIGNED",
    targetType: "Member",
    targetId: memberId,
    result: AuditResult.SUCCESS,
    ipAddress: meta.ipAddress ?? null,
    userAgent: meta.userAgent ?? null,
    metadata: { position, committeeId: targetCommitteeId },
  });
}

export async function endLeadershipAssignment(
  actor: AuthPrincipal,
  assignmentId: string,
  meta: { ipAddress?: string | null; userAgent?: string | null },
) {
  assertPermission(actor, PERMISSIONS.LEADERSHIP_ASSIGNMENT_MANAGE);

  const prisma = getPrismaClient();
  const existing = await prisma.leadershipAssignment.findUnique({
    where: { id: assignmentId },
  });

  if (!existing) throw new NotFoundError("Leadership assignment not found.");

  if (!existing.endedAt) {
    await prisma.leadershipAssignment.update({
      where: { id: assignmentId },
      data: { endedAt: new Date() },
    });

    await recordAuditEvent({
      actorUserId: actor.userId,
      action: "LEADERSHIP_ENDED",
      targetType: "LeadershipAssignment",
      targetId: assignmentId,
      result: AuditResult.SUCCESS,
      ipAddress: meta.ipAddress ?? null,
      userAgent: meta.userAgent ?? null,
      metadata: { memberId: existing.memberId, position: existing.position },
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
export async function getPublicApprovedLeadershipFromDb(): Promise<PublicSafeLeader[]> {
  try {
    const prisma = getPrismaClient();
    const rows = await prisma.leadershipAssignment.findMany({
      where: {
        endedAt: null,
        member: { status: "ACTIVE" },
      },
      include: {
        member: { select: { fullNameEn: true, fullNameAr: true, avatarUrl: true } },
        committee: { select: { slug: true } },
      },
      orderBy: { position: "asc" },
    });

    return rows.map((row) => ({
      id: row.id,
      position: row.position.toLowerCase() as PublicSafeLeader["position"],
      displayName: {
        en: row.member.fullNameEn,
        ar: row.member.fullNameAr,
      },
      ...(row.committee?.slug ? { committeeSlug: row.committee.slug } : {}),
      ...(row.member.avatarUrl ? { avatarUrl: row.member.avatarUrl } : {}),
    }));
  } catch {
    return [];
  }
}

import "server-only";
import { NotFoundError } from "@/lib/errors";
import { getPrismaClient } from "@/lib/prisma";
import { assertPermission, PERMISSIONS, type AuthPrincipal } from "@/modules/rbac";

export async function listCommitteesWithStats(actor: AuthPrincipal) {
  assertPermission(actor, PERMISSIONS.COMMITTEES_RECORD_VIEW_ALL);

  const prisma = getPrismaClient();
  const committees = await prisma.committee.findMany({
    orderBy: { code: "asc" },
    include: {
      memberships: {
        where: { endedAt: null, member: { status: "ACTIVE" } },
        select: { id: true },
      },
      leadershipAssignments: {
        where: { endedAt: null, member: { status: "ACTIVE" } },
        include: {
          member: {
            select: { id: true, fullNameEn: true, fullNameAr: true, memberCode: true },
          },
        },
      },
    },
  });

  return committees.map((c) => {
    const head =
      c.leadershipAssignments.find((l) => l.position === "COMMITTEE_HEAD")?.member ?? null;
    const viceHead =
      c.leadershipAssignments.find((l) => l.position === "COMMITTEE_VICE_HEAD")?.member ?? null;

    return {
      id: c.id,
      code: c.code,
      slug: c.slug,
      nameEn: c.nameEn,
      nameAr: c.nameAr,
      descriptionEn: c.descriptionEn,
      descriptionAr: c.descriptionAr,
      category: c.category,
      isActive: c.isActive,
      activeMemberCount: c.memberships.length,
      head,
      viceHead,
    };
  });
}

export async function getCommitteeDetailBySlug(actor: AuthPrincipal, slug: string) {
  assertPermission(actor, PERMISSIONS.COMMITTEES_RECORD_VIEW_ALL);

  const prisma = getPrismaClient();
  const committee = await prisma.committee.findUnique({
    where: { slug },
    include: {
      memberships: {
        orderBy: { startedAt: "desc" },
        include: {
          member: {
            select: {
              id: true,
              memberCode: true,
              fullNameEn: true,
              fullNameAr: true,
              status: true,
              joinedAt: true,
            },
          },
        },
      },
      leadershipAssignments: {
        orderBy: { startedAt: "desc" },
        include: {
          member: {
            select: { id: true, memberCode: true, fullNameEn: true, fullNameAr: true },
          },
        },
      },
    },
  });

  if (!committee) {
    throw new NotFoundError("Committee not found.");
  }

  const activeMembers = committee.memberships.filter(
    (m) => m.endedAt === null && m.member.status === "ACTIVE",
  );
  const historicalMembers = committee.memberships.filter((m) => m.endedAt !== null);
  const activeHead =
    committee.leadershipAssignments.find(
      (l) => l.endedAt === null && l.position === "COMMITTEE_HEAD",
    ) ?? null;
  const activeViceHead =
    committee.leadershipAssignments.find(
      (l) => l.endedAt === null && l.position === "COMMITTEE_VICE_HEAD",
    ) ?? null;

  return {
    committee,
    activeHead,
    activeViceHead,
    activeMembers,
    historicalMembers,
  };
}

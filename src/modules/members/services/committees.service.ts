import "server-only";
import { FunctionalRoleKey } from "@/generated/prisma/client";
import { AuthorizationError, NotFoundError } from "@/lib/errors";
import { getPrismaClient } from "@/lib/prisma";
import { PERMISSIONS, resolveQueryScope, type AuthPrincipal } from "@/modules/rbac";

export async function listCommitteesWithStats(actor: AuthPrincipal) {
  const scope = resolveQueryScope(actor, PERMISSIONS.COMMITTEES_VIEW);

  const prisma = getPrismaClient();
  const committees = await prisma.committee.findMany({
    where:
      scope.mode === "COMMITTEE"
        ? { id: scope.committeeId }
        : scope.mode === "OWN"
          ? { id: "__none__" }
          : {},
    orderBy: { code: "asc" },
    select: {
      id: true,
      code: true,
      slug: true,
      nameEn: true,
      nameAr: true,
      descriptionEn: true,
      descriptionAr: true,
      category: true,
      isActive: true,
      _count: {
        select: {
          memberships: {
            where: { endedAt: null, member: { status: "ACTIVE" } },
          },
        },
      },
      functionalRoleAssignments: {
        where: {
          endedAt: null,
          member: { status: "ACTIVE" },
          roleKey: {
            in: [FunctionalRoleKey.COMMITTEE_HEAD, FunctionalRoleKey.COMMITTEE_VICE_HEAD],
          },
        },
        select: {
          roleKey: true,
          member: {
            select: { id: true, fullNameEn: true, fullNameAr: true, memberCode: true },
          },
        },
      },
    },
  });

  return committees.map((c) => {
    const head =
      c.functionalRoleAssignments.find((l) => l.roleKey === FunctionalRoleKey.COMMITTEE_HEAD)
        ?.member ?? null;
    const viceHead =
      c.functionalRoleAssignments.find((l) => l.roleKey === FunctionalRoleKey.COMMITTEE_VICE_HEAD)
        ?.member ?? null;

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
      activeMemberCount: c._count.memberships,
      head,
      viceHead,
    };
  });
}

export async function getCommitteeDetailBySlug(actor: AuthPrincipal, slug: string) {
  const scope = resolveQueryScope(actor, PERMISSIONS.COMMITTEES_VIEW);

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
      functionalRoleAssignments: {
        where: {
          roleKey: {
            in: [FunctionalRoleKey.COMMITTEE_HEAD, FunctionalRoleKey.COMMITTEE_VICE_HEAD],
          },
        },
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

  if (scope.mode === "COMMITTEE" && scope.committeeId !== committee.id) {
    throw new AuthorizationError("You do not have permission to view this committee.");
  }

  const activeMembers = committee.memberships.filter(
    (m) => m.endedAt === null && m.member.status === "ACTIVE",
  );
  const historicalMembers = committee.memberships.filter((m) => m.endedAt !== null);
  const activeHead =
    committee.functionalRoleAssignments.find(
      (l) => l.endedAt === null && l.roleKey === FunctionalRoleKey.COMMITTEE_HEAD,
    ) ?? null;
  const activeViceHead =
    committee.functionalRoleAssignments.find(
      (l) => l.endedAt === null && l.roleKey === FunctionalRoleKey.COMMITTEE_VICE_HEAD,
    ) ?? null;

  return {
    committee,
    activeHead: activeHead ? { ...activeHead, position: activeHead.roleKey } : null,
    activeViceHead: activeViceHead ? { ...activeViceHead, position: activeViceHead.roleKey } : null,
    activeMembers,
    historicalMembers,
  };
}

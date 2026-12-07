import "server-only";
import {
  AccountStatus,
  AuditResult,
  type PermissionOverrideEffect,
  type PermissionScope,
  SystemRole,
} from "@/generated/prisma/client";
import { ConflictError, NotFoundError, ValidationError } from "@/lib/errors";
import { buildPaginationMeta, normalizePagination } from "@/lib/pagination";
import { getPrismaClient } from "@/lib/prisma";
import { recordAuditEvent } from "@/modules/audit";
import {
  assertValidExternalOverride,
  assertValidFunctionalRolePermission,
  requireSuperAdmin,
  resolveEffectivePermissions,
  type AuthPrincipal,
  type FunctionalRoleValue,
  type MembershipStatusValue,
  type OverrideEffectValue,
  type PermissionScopeValue,
  type PermissionTraceEntry,
  type SystemRoleValue,
} from "@/modules/rbac";

export interface RequestMeta {
  ipAddress?: string | null;
  userAgent?: string | null;
}

export interface FunctionalRolePermissionEntry {
  permissionId: string;
  permissionKey: string;
  scope: PermissionScopeValue;
}

export interface FunctionalRoleSummary {
  id: string;
  key: FunctionalRoleValue;
  nameEn: string;
  nameAr: string;
  descriptionEn: string;
  descriptionAr: string;
  requiresCommittee: boolean;
  isSingleOccupant: boolean;
  assignedUserCount: number;
  permissions: FunctionalRolePermissionEntry[];
}

export interface CatalogPermissionSummary {
  id: string;
  key: string;
  module: string;
  nameEn: string;
  nameAr: string;
  descriptionEn: string;
  descriptionAr: string;
  allowedScopes: PermissionScopeValue[];
  isSuperAdminOnly: boolean;
  allowExternalOverride: boolean;
  isOperational: boolean;
}

export interface FunctionalRolesOverview {
  functionalRoles: FunctionalRoleSummary[];
  studentBaselinePermissions: FunctionalRolePermissionEntry[];
  permissions: CatalogPermissionSummary[];
}

export async function listFunctionalRolesAndPermissions(
  actor: AuthPrincipal,
): Promise<FunctionalRolesOverview> {
  requireSuperAdmin(actor);

  const prisma = getPrismaClient();
  const [functionalRoles, studentBaseline, permissions] = await Promise.all([
    prisma.functionalRole.findMany({
      orderBy: { sortOrder: "asc" },
      include: {
        permissions: {
          include: {
            permission: { select: { id: true, key: true } },
          },
        },
        _count: {
          select: {
            assignments: { where: { endedAt: null } },
          },
        },
      },
    }),
    prisma.systemRolePermission.findMany({
      where: { systemRole: SystemRole.STUDENT },
      include: { permission: { select: { id: true, key: true } } },
    }),
    prisma.permission.findMany({
      where: { isActive: true },
      orderBy: [{ module: "asc" }, { key: "asc" }],
    }),
  ]);

  return {
    functionalRoles: functionalRoles.map((role) => ({
      id: role.id,
      key: role.key as FunctionalRoleValue,
      nameEn: role.nameEn,
      nameAr: role.nameAr,
      descriptionEn: role.descriptionEn,
      descriptionAr: role.descriptionAr,
      requiresCommittee: role.requiresCommittee,
      isSingleOccupant: role.isSingleOccupant,
      assignedUserCount: role._count.assignments,
      permissions: role.permissions.map((rp) => ({
        permissionId: rp.permission.id,
        permissionKey: rp.permission.key,
        scope: rp.scope as PermissionScopeValue,
      })),
    })),
    studentBaselinePermissions: studentBaseline.map((sp) => ({
      permissionId: sp.permission.id,
      permissionKey: sp.permission.key,
      scope: sp.scope as PermissionScopeValue,
    })),
    permissions: permissions.map((p) => ({
      id: p.id,
      key: p.key,
      module: p.module,
      nameEn: p.nameEn,
      nameAr: p.nameAr,
      descriptionEn: p.descriptionEn,
      descriptionAr: p.descriptionAr,
      allowedScopes: p.allowedScopes as PermissionScopeValue[],
      isSuperAdminOnly: p.isSuperAdminOnly,
      allowExternalOverride: p.allowExternalOverride,
      isOperational: p.isOperational,
    })),
  };
}

export async function setFunctionalRolePermission(
  actor: AuthPrincipal,
  input: {
    functionalRoleId: string;
    permissionId: string;
    granted: boolean;
    scope?: PermissionScopeValue;
  },
  meta: RequestMeta,
): Promise<{
  roleKey: FunctionalRoleValue;
  permissionKey: string;
  granted: boolean;
  scope: PermissionScopeValue | null;
}> {
  requireSuperAdmin(actor);

  const prisma = getPrismaClient();
  const [role, permission, existing] = await Promise.all([
    prisma.functionalRole.findUnique({ where: { id: input.functionalRoleId } }),
    prisma.permission.findUnique({ where: { id: input.permissionId } }),
    prisma.functionalRolePermission.findUnique({
      where: {
        functionalRoleId_permissionId: {
          functionalRoleId: input.functionalRoleId,
          permissionId: input.permissionId,
        },
      },
    }),
  ]);

  if (!role || !permission) {
    throw new NotFoundError("Functional Role or Permission record not found.");
  }

  if (input.granted) {
    const resolvedScope =
      input.scope ??
      (permission.allowedScopes.includes("COMMITTEE") && role.requiresCommittee
        ? "COMMITTEE"
        : (permission.allowedScopes[0] as PermissionScopeValue));

    assertValidFunctionalRolePermission({
      permissionKey: permission.key,
      scope: resolvedScope,
    });

    await prisma.functionalRolePermission.upsert({
      where: {
        functionalRoleId_permissionId: {
          functionalRoleId: role.id,
          permissionId: permission.id,
        },
      },
      update: {
        scope: resolvedScope as PermissionScope,
        updatedById: actor.userId,
      },
      create: {
        functionalRoleId: role.id,
        permissionId: permission.id,
        scope: resolvedScope as PermissionScope,
        updatedById: actor.userId,
      },
    });

    const action = existing
      ? "RBAC_FUNCTIONAL_ROLE_PERMISSION_SCOPE_CHANGED"
      : "RBAC_FUNCTIONAL_ROLE_PERMISSION_ADDED";

    await recordAuditEvent({
      actorUserId: actor.userId,
      action,
      targetType: "FunctionalRole",
      targetId: role.key,
      result: AuditResult.SUCCESS,
      ipAddress: meta.ipAddress ?? null,
      userAgent: meta.userAgent ?? null,
      metadata: {
        roleKey: role.key,
        permissionKey: permission.key,
        previousValue: existing ? { granted: true, scope: existing.scope } : { granted: false },
        newValue: { granted: true, scope: resolvedScope },
      },
    });

    return {
      roleKey: role.key as FunctionalRoleValue,
      permissionKey: permission.key,
      granted: true,
      scope: resolvedScope,
    };
  }

  if (existing) {
    await prisma.functionalRolePermission.delete({
      where: { id: existing.id },
    });

    await recordAuditEvent({
      actorUserId: actor.userId,
      action: "RBAC_FUNCTIONAL_ROLE_PERMISSION_REMOVED",
      targetType: "FunctionalRole",
      targetId: role.key,
      result: AuditResult.SUCCESS,
      ipAddress: meta.ipAddress ?? null,
      userAgent: meta.userAgent ?? null,
      metadata: {
        roleKey: role.key,
        permissionKey: permission.key,
        previousValue: { granted: true, scope: existing.scope },
        newValue: { granted: false },
      },
    });
  }

  return {
    roleKey: role.key as FunctionalRoleValue,
    permissionKey: permission.key,
    granted: false,
    scope: null,
  };
}

export interface PlatformUserRbacSummary {
  id: string;
  username: string;
  displayName: string;
  systemRole: SystemRoleValue;
  accountStatus: string;
  memberId: string | null;
  memberCode: string | null;
  membershipStatus: MembershipStatusValue | null;
  activeCommitteeCode: string | null;
  functionalRole: FunctionalRoleValue | null;
  activeOverrideCount: number;
}

export interface PlatformUserRbacPage {
  items: PlatformUserRbacSummary[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export async function listPlatformUsersForRbac(
  actor: AuthPrincipal,
  query?: { search?: string; page?: number; pageSize?: number },
): Promise<PlatformUserRbacPage> {
  requireSuperAdmin(actor);

  const prisma = getPrismaClient();
  const q = query?.search?.trim();
  const { page, pageSize, skip, take } = normalizePagination({
    page: query?.page,
    pageSize: query?.pageSize,
  });

  const where = q
    ? {
        OR: [
          { username: { contains: q, mode: "insensitive" as const } },
          { email: { contains: q, mode: "insensitive" as const } },
          { displayName: { contains: q, mode: "insensitive" as const } },
          { memberProfile: { memberCode: { contains: q, mode: "insensitive" as const } } },
        ],
      }
    : {};

  const [totalCount, users] = await Promise.all([
    prisma.user.count({ where }),
    prisma.user.findMany({
      where,
      orderBy: [{ systemRole: "asc" }, { createdAt: "desc" }, { id: "desc" }],
      skip,
      take,
      select: {
        id: true,
        username: true,
        displayName: true,
        systemRole: true,
        status: true,
        memberProfile: {
          select: {
            id: true,
            memberCode: true,
            status: true,
            committeeMemberships: {
              where: { endedAt: null },
              select: { committee: { select: { code: true } } },
              take: 1,
            },
            functionalRoleAssignments: {
              where: { endedAt: null },
              select: { roleKey: true },
              take: 1,
            },
          },
        },
        _count: {
          select: {
            permissionOverrides: { where: { revokedAt: null } },
          },
        },
      },
    }),
  ]);

  const meta = buildPaginationMeta(totalCount, page, pageSize);

  return {
    items: users.map((u) => ({
      id: u.id,
      username: u.username,
      displayName: u.displayName,
      systemRole: u.systemRole as SystemRoleValue,
      accountStatus: u.status,
      memberId: u.memberProfile?.id ?? null,
      memberCode: u.memberProfile?.memberCode ?? null,
      membershipStatus: (u.memberProfile?.status ?? null) as MembershipStatusValue | null,
      activeCommitteeCode: u.memberProfile?.committeeMemberships[0]?.committee.code ?? null,
      functionalRole: (u.memberProfile?.functionalRoleAssignments[0]?.roleKey ??
        null) as FunctionalRoleValue | null,
      activeOverrideCount: u._count.permissionOverrides,
    })),
    totalCount: meta.totalCount,
    page: meta.page,
    pageSize: meta.pageSize,
    totalPages: meta.totalPages,
  };
}

export interface UserAuthorizationDetail {
  user: {
    id: string;
    username: string;
    displayName: string;
    systemRole: SystemRoleValue;
    status: string;
    member: {
      id: string;
      memberCode: string;
      fullNameEn: string;
      fullNameAr: string;
      status: MembershipStatusValue;
      activeCommittee: { id: string; code: string; nameEn: string; nameAr: string } | null;
      functionalRole: FunctionalRoleValue | null;
    } | null;
  };
  trace: PermissionTraceEntry[];
  activeOverrides: {
    id: string;
    permissionId: string;
    permissionKey: string;
    permissionNameEn: string;
    permissionNameAr: string;
    effect: OverrideEffectValue;
    scope: PermissionScopeValue;
    committeeCode: string | null;
    reason: string;
    createdByUsername: string;
    createdAt: Date;
  }[];
  overrideHistory: {
    id: string;
    permissionKey: string;
    effect: OverrideEffectValue;
    scope: PermissionScopeValue;
    committeeCode: string | null;
    reason: string;
    createdByUsername: string;
    createdAt: Date;
    revokedAt: Date | null;
    revokedByUsername: string | null;
    revokedReason: string | null;
  }[];
  overrideablePermissions: CatalogPermissionSummary[];
  committees: { id: string; code: string; nameEn: string; nameAr: string }[];
}

export async function getUserAuthorizationDetail(
  actor: AuthPrincipal,
  targetUserId: string,
): Promise<UserAuthorizationDetail> {
  requireSuperAdmin(actor);

  const prisma = getPrismaClient();
  const [user, studentBaseGrants, permissions, committees] = await Promise.all([
    prisma.user.findUnique({
      where: { id: targetUserId },
      include: {
        memberProfile: {
          include: {
            committeeMemberships: {
              where: { endedAt: null },
              include: {
                committee: { select: { id: true, code: true, nameEn: true, nameAr: true } },
              },
              take: 1,
            },
            functionalRoleAssignments: {
              where: { endedAt: null },
              include: {
                functionalRole: {
                  include: {
                    permissions: {
                      include: { permission: { select: { key: true, isActive: true } } },
                    },
                  },
                },
              },
              take: 1,
            },
          },
        },
        permissionOverrides: {
          orderBy: { createdAt: "desc" },
          include: {
            permission: {
              select: { id: true, key: true, nameEn: true, nameAr: true, isActive: true },
            },
            committee: { select: { code: true } },
            createdBy: { select: { username: true } },
            revokedBy: { select: { username: true } },
          },
        },
      },
    }),
    prisma.systemRolePermission.findMany({
      where: { systemRole: SystemRole.STUDENT, permission: { isActive: true } },
      include: { permission: { select: { key: true } } },
    }),
    prisma.permission.findMany({
      where: { isActive: true, isSuperAdminOnly: false, allowExternalOverride: true },
      orderBy: [{ module: "asc" }, { key: "asc" }],
    }),
    prisma.committee.findMany({
      where: { isActive: true },
      orderBy: { code: "asc" },
      select: { id: true, code: true, nameEn: true, nameAr: true },
    }),
  ]);

  if (!user) {
    throw new NotFoundError("User not found.");
  }

  const member = user.memberProfile;
  const activeMembership = member?.committeeMemberships[0] ?? null;
  const activeAssignment = member?.functionalRoleAssignments[0] ?? null;

  const resolved = resolveEffectivePermissions({
    accountStatus: user.status,
    systemRole: user.systemRole as SystemRoleValue,
    functionalRole: (activeAssignment?.roleKey ?? null) as FunctionalRoleValue | null,
    membershipStatus: (member?.status ?? null) as MembershipStatusValue | null,
    activeCommitteeId: activeMembership?.committeeId ?? null,
    systemRoleGrants: studentBaseGrants.map((g) => ({
      permissionKey: g.permission.key,
      scope: g.scope as PermissionScopeValue,
    })),
    functionalRoleGrants: (activeAssignment?.functionalRole.permissions ?? [])
      .filter((fp) => fp.permission.isActive)
      .map((fp) => ({
        permissionKey: fp.permission.key,
        scope: fp.scope as PermissionScopeValue,
      })),
    userOverrides: user.permissionOverrides
      .filter((ov) => ov.permission.isActive && !ov.revokedAt)
      .map((ov) => ({
        permissionKey: ov.permission.key,
        effect: ov.effect as OverrideEffectValue,
        scope: ov.scope as PermissionScopeValue,
        committeeId: ov.committeeId,
        revokedAt: ov.revokedAt,
      })),
  });

  const activeOverrides = user.permissionOverrides
    .filter((ov) => !ov.revokedAt)
    .map((ov) => ({
      id: ov.id,
      permissionId: ov.permission.id,
      permissionKey: ov.permission.key,
      permissionNameEn: ov.permission.nameEn,
      permissionNameAr: ov.permission.nameAr,
      effect: ov.effect as OverrideEffectValue,
      scope: ov.scope as PermissionScopeValue,
      committeeCode: ov.committee?.code ?? null,
      reason: ov.reason,
      createdByUsername: ov.createdBy.username,
      createdAt: ov.createdAt,
    }));

  const overrideHistory = user.permissionOverrides.map((ov) => ({
    id: ov.id,
    permissionKey: ov.permission.key,
    effect: ov.effect as OverrideEffectValue,
    scope: ov.scope as PermissionScopeValue,
    committeeCode: ov.committee?.code ?? null,
    reason: ov.reason,
    createdByUsername: ov.createdBy.username,
    createdAt: ov.createdAt,
    revokedAt: ov.revokedAt,
    revokedByUsername: ov.revokedBy?.username ?? null,
    revokedReason: ov.revokedReason,
  }));

  return {
    user: {
      id: user.id,
      username: user.username,
      displayName: user.displayName,
      systemRole: user.systemRole as SystemRoleValue,
      status: user.status,
      member: member
        ? {
            id: member.id,
            memberCode: member.memberCode,
            fullNameEn: member.fullNameEn,
            fullNameAr: member.fullNameAr,
            status: member.status as MembershipStatusValue,
            activeCommittee: activeMembership?.committee ?? null,
            functionalRole: (activeAssignment?.roleKey ?? null) as FunctionalRoleValue | null,
          }
        : null,
    },
    trace: resolved.trace,
    activeOverrides,
    overrideHistory,
    overrideablePermissions: permissions.map((p) => ({
      id: p.id,
      key: p.key,
      module: p.module,
      nameEn: p.nameEn,
      nameAr: p.nameAr,
      descriptionEn: p.descriptionEn,
      descriptionAr: p.descriptionAr,
      allowedScopes: p.allowedScopes as PermissionScopeValue[],
      isSuperAdminOnly: p.isSuperAdminOnly,
      allowExternalOverride: p.allowExternalOverride,
      isOperational: p.isOperational,
    })),
    committees,
  };
}

export async function createUserPermissionOverride(
  actor: AuthPrincipal,
  input: {
    userId: string;
    permissionId: string;
    effect: OverrideEffectValue;
    scope: PermissionScopeValue;
    committeeId?: string | null;
    reason: string;
  },
  meta: RequestMeta,
) {
  requireSuperAdmin(actor);

  const reason = input.reason.trim();
  if (reason.length < 3) {
    throw new ValidationError("An administrative reason (at least 3 characters) is required.");
  }

  const prisma = getPrismaClient();
  const [targetUser, permission] = await Promise.all([
    prisma.user.findUnique({ where: { id: input.userId }, select: { id: true, systemRole: true } }),
    prisma.permission.findUnique({ where: { id: input.permissionId } }),
  ]);

  if (!targetUser) throw new NotFoundError("Target user not found.");
  if (!permission) throw new NotFoundError("Permission not found.");

  if (targetUser.systemRole === SystemRole.SUPER_ADMIN) {
    throw new ConflictError(
      "SUPER_ADMIN accounts have unrestricted platform authority and cannot be modified via External Permission overrides.",
    );
  }

  const committeeId =
    input.committeeId && input.committeeId.trim().length > 0 ? input.committeeId.trim() : null;

  assertValidExternalOverride({
    permissionKey: permission.key,
    effect: input.effect,
    scope: input.scope,
    committeeId,
  });

  if (committeeId) {
    const committeeExists = await prisma.committee.findUnique({
      where: { id: committeeId },
      select: { id: true },
    });
    if (!committeeExists) {
      throw new NotFoundError("Target committee not found.");
    }
  }

  const now = new Date();
  const created = await prisma.$transaction(async (tx) => {
    // Supersede any active override for the exact same (user, permission, scope, committee) slot
    await tx.userPermissionOverride.updateMany({
      where: {
        userId: targetUser.id,
        permissionId: permission.id,
        scope: input.scope as PermissionScope,
        committeeId,
        revokedAt: null,
      },
      data: {
        revokedAt: now,
        revokedById: actor.userId,
        revokedReason: "Superseded by updated External Permission override",
      },
    });

    return tx.userPermissionOverride.create({
      data: {
        userId: targetUser.id,
        permissionId: permission.id,
        effect: input.effect as PermissionOverrideEffect,
        scope: input.scope as PermissionScope,
        committeeId,
        reason,
        createdById: actor.userId,
      },
    });
  });

  await recordAuditEvent({
    actorUserId: actor.userId,
    action:
      input.effect === "GRANT"
        ? "RBAC_EXTERNAL_PERMISSION_GRANTED"
        : "RBAC_EXTERNAL_PERMISSION_DENIED",
    targetType: "User",
    targetId: targetUser.id,
    result: AuditResult.SUCCESS,
    ipAddress: meta.ipAddress ?? null,
    userAgent: meta.userAgent ?? null,
    metadata: {
      overrideId: created.id,
      permissionKey: permission.key,
      effect: input.effect,
      scope: input.scope,
      committeeId,
      reason,
    },
  });

  return created;
}

export async function revokeUserPermissionOverride(
  actor: AuthPrincipal,
  input: { overrideId: string; reason?: string },
  meta: RequestMeta,
) {
  requireSuperAdmin(actor);

  const prisma = getPrismaClient();
  const existing = await prisma.userPermissionOverride.findUnique({
    where: { id: input.overrideId },
    include: { permission: { select: { key: true } } },
  });

  if (!existing) throw new NotFoundError("External Permission override not found.");
  if (existing.revokedAt) return existing;

  const updated = await prisma.userPermissionOverride.update({
    where: { id: existing.id },
    data: {
      revokedAt: new Date(),
      revokedById: actor.userId,
      revokedReason: input.reason?.trim() || "Revoked by Super Administrator",
    },
  });

  await recordAuditEvent({
    actorUserId: actor.userId,
    action: "RBAC_EXTERNAL_PERMISSION_REVOKED",
    targetType: "User",
    targetId: existing.userId,
    result: AuditResult.SUCCESS,
    ipAddress: meta.ipAddress ?? null,
    userAgent: meta.userAgent ?? null,
    metadata: {
      overrideId: existing.id,
      permissionKey: existing.permission.key,
      previousEffect: existing.effect,
      previousScope: existing.scope,
      reason: updated.revokedReason,
    },
  });

  return updated;
}

export async function changeUserSystemRole(
  actor: AuthPrincipal,
  input: { targetUserId: string; newSystemRole: SystemRoleValue; reason?: string },
  meta: RequestMeta,
) {
  requireSuperAdmin(actor);

  const prisma = getPrismaClient();
  const target = await prisma.user.findUnique({
    where: { id: input.targetUserId },
    select: { id: true, username: true, systemRole: true, status: true },
  });

  if (!target) throw new NotFoundError("Target user not found.");
  if (target.systemRole === input.newSystemRole) return target;

  // Prevent demoting the last active SUPER_ADMIN
  if (target.systemRole === SystemRole.SUPER_ADMIN && input.newSystemRole === SystemRole.STUDENT) {
    const activeSuperAdminCount = await prisma.user.count({
      where: { systemRole: SystemRole.SUPER_ADMIN, status: AccountStatus.ACTIVE },
    });
    if (activeSuperAdminCount <= 1) {
      throw new ConflictError("Cannot demote the last active SUPER_ADMIN account.");
    }
  }

  const updated = await prisma.user.update({
    where: { id: target.id },
    data: { systemRole: input.newSystemRole as SystemRole },
  });

  await recordAuditEvent({
    actorUserId: actor.userId,
    action: "RBAC_SYSTEM_ROLE_CHANGED",
    targetType: "User",
    targetId: target.id,
    result: AuditResult.SUCCESS,
    ipAddress: meta.ipAddress ?? null,
    userAgent: meta.userAgent ?? null,
    metadata: {
      previousValue: { systemRole: target.systemRole },
      newValue: { systemRole: input.newSystemRole },
      reason: input.reason?.trim() || null,
    },
  });

  return updated;
}

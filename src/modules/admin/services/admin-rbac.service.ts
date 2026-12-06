import "server-only";
import { AuditResult } from "@/generated/prisma/client";
import { AuthorizationError, ConflictError, NotFoundError } from "@/lib/errors";
import { getPrismaClient } from "@/lib/prisma";
import { recordAuditEvent } from "@/modules/audit";
import { assertPermission, PERMISSIONS, ROLE_KEYS, type AuthPrincipal } from "@/modules/rbac";

/**
 * Critical SYSTEM_ADMIN permissions that can NEVER be revoked, preventing platform lockout.
 */
export const PROTECTED_SYSTEM_ADMIN_PERMISSIONS = new Set<string>([
  PERMISSIONS.ADMIN_DASHBOARD_VIEW,
  PERMISSIONS.RBAC_ROLES_VIEW,
  PERMISSIONS.RBAC_ROLES_MANAGE,
  PERMISSIONS.AUDIT_LOGS_VIEW,
  PERMISSIONS.SETTINGS_SYSTEM_VIEW,
  PERMISSIONS.SETTINGS_SYSTEM_MANAGE,
]);

export interface AdminRoleSummary {
  id: string;
  key: string;
  nameEn: string;
  nameAr: string;
  descriptionEn: string;
  descriptionAr: string;
  isSystem: boolean;
  assignedUserCount: number;
  permissionKeys: string[];
}

export interface AdminPermissionSummary {
  id: string;
  key: string;
  module: string;
  resource: string;
  action: string;
  scope: string;
  descriptionEn: string;
  descriptionAr: string;
}

export interface RolesAndPermissionsOverview {
  roles: AdminRoleSummary[];
  permissions: AdminPermissionSummary[];
}

export async function listRolesAndPermissions(
  actor: AuthPrincipal,
): Promise<RolesAndPermissionsOverview> {
  assertPermission(actor, PERMISSIONS.RBAC_ROLES_VIEW);

  const prisma = getPrismaClient();
  const [roles, permissions] = await Promise.all([
    prisma.role.findMany({
      orderBy: { key: "asc" },
      include: {
        rolePermissions: {
          include: {
            permission: { select: { key: true } },
          },
        },
        _count: {
          select: { userRoles: true },
        },
      },
    }),
    prisma.permission.findMany({
      orderBy: [{ module: "asc" }, { key: "asc" }],
    }),
  ]);

  return {
    roles: roles.map((role) => ({
      id: role.id,
      key: role.key,
      nameEn: role.nameEn,
      nameAr: role.nameAr,
      descriptionEn: role.descriptionEn,
      descriptionAr: role.descriptionAr,
      isSystem: role.isSystem,
      assignedUserCount: role._count.userRoles,
      permissionKeys: role.rolePermissions.map((rp) => rp.permission.key),
    })),
    permissions: permissions.map((p) => ({
      id: p.id,
      key: p.key,
      module: p.module,
      resource: p.resource,
      action: p.action,
      scope: p.scope,
      descriptionEn: p.descriptionEn,
      descriptionAr: p.descriptionAr,
    })),
  };
}

export interface ToggleRolePermissionInput {
  roleId: string;
  permissionId: string;
  granted: boolean;
}

export interface RequestMeta {
  ipAddress?: string | null;
  userAgent?: string | null;
}

/**
 * Pure guard function for testing and server enforcement of RBAC mutation invariants.
 */
export function assertSafeRolePermissionMutation(params: {
  actorRoles: readonly string[];
  targetRoleKey: string;
  permissionKey: string;
  granted: boolean;
}): void {
  // Only SYSTEM_ADMIN may modify SYSTEM_ADMIN role
  if (
    params.targetRoleKey === ROLE_KEYS.SYSTEM_ADMIN &&
    !params.actorRoles.includes(ROLE_KEYS.SYSTEM_ADMIN)
  ) {
    throw new AuthorizationError("Only System Administrators may modify SYSTEM_ADMIN permissions.");
  }

  // Never allow revoking critical governance permissions from SYSTEM_ADMIN
  if (
    !params.granted &&
    params.targetRoleKey === ROLE_KEYS.SYSTEM_ADMIN &&
    PROTECTED_SYSTEM_ADMIN_PERMISSIONS.has(params.permissionKey)
  ) {
    throw new ConflictError("Critical System Administrator permissions cannot be revoked.");
  }

  // Prevent an administrator from removing their own administrative dashboard/RBAC access
  if (
    !params.granted &&
    params.actorRoles.includes(params.targetRoleKey) &&
    (params.permissionKey === PERMISSIONS.ADMIN_DASHBOARD_VIEW ||
      params.permissionKey === PERMISSIONS.RBAC_ROLES_MANAGE)
  ) {
    throw new ConflictError("You cannot revoke your own administrative access.");
  }
}

export async function toggleRolePermission(
  actor: AuthPrincipal,
  input: ToggleRolePermissionInput,
  meta: RequestMeta,
): Promise<{ roleKey: string; permissionKey: string; granted: boolean }> {
  assertPermission(actor, PERMISSIONS.RBAC_ROLES_MANAGE);

  const prisma = getPrismaClient();
  const [role, permission] = await Promise.all([
    prisma.role.findUnique({ where: { id: input.roleId } }),
    prisma.permission.findUnique({ where: { id: input.permissionId } }),
  ]);

  if (!role || !permission) {
    throw new NotFoundError("Role or permission record not found.");
  }

  assertSafeRolePermissionMutation({
    actorRoles: actor.roles,
    targetRoleKey: role.key,
    permissionKey: permission.key,
    granted: input.granted,
  });

  if (input.granted) {
    await prisma.rolePermission.upsert({
      where: {
        roleId_permissionId: {
          roleId: role.id,
          permissionId: permission.id,
        },
      },
      update: {},
      create: {
        roleId: role.id,
        permissionId: permission.id,
      },
    });
  } else {
    await prisma.rolePermission.deleteMany({
      where: {
        roleId: role.id,
        permissionId: permission.id,
      },
    });
  }

  await recordAuditEvent({
    actorUserId: actor.userId,
    action: input.granted ? "RBAC_PERMISSION_GRANTED" : "RBAC_PERMISSION_REVOKED",
    targetType: "Role",
    targetId: role.key,
    result: AuditResult.SUCCESS,
    ipAddress: meta.ipAddress ?? null,
    userAgent: meta.userAgent ?? null,
    metadata: {
      roleKey: role.key,
      permissionKey: permission.key,
      granted: input.granted,
    },
  });

  return { roleKey: role.key, permissionKey: permission.key, granted: input.granted };
}

import { AuthorizationError } from "@/lib/errors";
import { ROLE_KEYS, type PermissionKey, type RoleKey } from "../constants/permissions";

export interface AuthPrincipal {
  userId: string;
  username: string;
  displayName: string;
  roles: readonly string[];
  permissions: readonly string[];
  assignedCommitteeId?: string | null;
}

export interface AuthorizationTarget {
  ownerUserId?: string | null;
  committeeId?: string | null;
}

/**
 * Pure server-side permission evaluator supporting module:resource:action:scope checks.
 * Never trust client-supplied roles or permissions — always construct AuthPrincipal from DB.
 */
export function hasPermission(
  principal: AuthPrincipal,
  permissionKey: PermissionKey,
  target?: AuthorizationTarget,
): boolean {
  if (!principal.permissions.includes(permissionKey)) {
    return false;
  }

  const scope = permissionKey.split(":")[3];

  if (scope === "own") {
    if (!target?.ownerUserId) return true;
    return target.ownerUserId === principal.userId;
  }

  if (scope === "assigned_committee") {
    if (!target?.committeeId) return Boolean(principal.assignedCommitteeId);
    return (
      Boolean(principal.assignedCommitteeId) && principal.assignedCommitteeId === target.committeeId
    );
  }

  return true;
}

export function hasRole(principal: AuthPrincipal, roleKey: RoleKey): boolean {
  return principal.roles.includes(roleKey);
}

/**
 * Enforces permission server-side and throws AuthorizationError (403) when denied.
 */
export function assertPermission(
  principal: AuthPrincipal,
  permissionKey: PermissionKey,
  target?: AuthorizationTarget,
): void {
  if (!hasPermission(principal, permissionKey, target)) {
    throw new AuthorizationError("You do not have permission to perform this action.");
  }
}

/**
 * Prevents privilege escalation: only SYSTEM_ADMIN may assign or revoke SYSTEM_ADMIN,
 * and no user may grant a role they are not authorized to manage.
 */
export function canManageRoleAssignment(actor: AuthPrincipal, targetRoleKey: string): boolean {
  if (!actor.permissions.includes("rbac:roles:manage:platform")) {
    return false;
  }

  if (targetRoleKey === ROLE_KEYS.SYSTEM_ADMIN) {
    return actor.roles.includes(ROLE_KEYS.SYSTEM_ADMIN);
  }

  return true;
}

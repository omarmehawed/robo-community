export {
  PERMISSION_CATALOG,
  PERMISSIONS,
  ROLE_CATALOG,
  ROLE_KEYS,
  type PermissionAction,
  type PermissionDefinition,
  type PermissionKey,
  type PermissionScope,
  type RoleDefinition,
  type RoleKey,
} from "./constants/permissions";
export {
  assertPermission,
  canManageRoleAssignment,
  hasPermission,
  hasRole,
  type AuthorizationTarget,
  type AuthPrincipal,
} from "./services/authorization.service";
export { syncRbacCatalog } from "./services/rbac-seed.service";

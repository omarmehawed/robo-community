import { AuthorizationError, ValidationError } from "@/lib/errors";
import {
  FUNCTIONAL_ROLE_BY_KEY,
  getAlumniAllowedScopes,
  OVERRIDE_EFFECTS,
  PERMISSION_BY_KEY,
  PERMISSION_CATALOG,
  PERMISSION_SCOPES,
  SYSTEM_ROLES,
  type FunctionalRoleValue,
  type OverrideEffectValue,
  type PermissionKey,
  type PermissionScopeValue,
  type SystemRoleValue,
} from "../constants/permissions";

export type AccountStatusValue =
  "CREATED" | "PENDING_ACTIVATION" | "ACTIVE" | "FROZEN" | "SUSPENDED" | "DISABLED";

export type MembershipStatusValue = "ACTIVE" | "INACTIVE" | "ALUMNI";

export type PermissionGrantSource =
  "SUPER_ADMIN" | "SYSTEM_ROLE" | "FUNCTIONAL_ROLE" | "EXTERNAL_GRANT";

export type PermissionBlockReason =
  | "NONE"
  | "ACCOUNT_STATUS"
  | "NOT_GRANTED"
  | "EXTERNAL_DENY"
  | "MEMBERSHIP_STATUS"
  | "MISSING_COMMITTEE"
  | "SUPER_ADMIN_ONLY";

export interface ResolvedPermissionGrant {
  key: PermissionKey;
  scope: PermissionScopeValue;
  committeeId: string | null;
  source: PermissionGrantSource;
}

export interface PermissionTraceEntry {
  key: PermissionKey;
  allowed: boolean;
  effectiveScope: PermissionScopeValue | null;
  committeeId: string | null;
  source: PermissionGrantSource | null;
  blockedBy: PermissionBlockReason;
  inheritedFromSystemRole: PermissionScopeValue | null;
  inheritedFromFunctionalRole: PermissionScopeValue | null;
  externalGrantScope: PermissionScopeValue | null;
  externalDenyScope: PermissionScopeValue | null;
}

export interface AuthPrincipal {
  userId: string;
  username: string;
  displayName: string;
  accountStatus?: AccountStatusValue;
  systemRole: SystemRoleValue;
  functionalRole: FunctionalRoleValue | null;
  membershipStatus: MembershipStatusValue | null;
  memberId: string | null;
  activeCommitteeId: string | null;
  activeCommitteeCode?: string | null;
  activeCommitteeNameEn?: string | null;
  activeCommitteeNameAr?: string | null;
  effectiveGrants: readonly ResolvedPermissionGrant[];
  permissions: readonly PermissionKey[];
}

export interface AuthorizationResource {
  ownerUserId?: string | null;
  ownerMemberId?: string | null;
  committeeId?: string | null;
}

export type ResolvedQueryScope =
  | { mode: "GLOBAL" }
  | { mode: "COMMITTEE"; committeeId: string }
  | { mode: "OWN"; userId: string; memberId: string | null };

export interface RawPermissionGrant {
  permissionKey: string;
  scope: PermissionScopeValue;
}

export interface RawUserOverride {
  permissionKey: string;
  effect: OverrideEffectValue;
  scope: PermissionScopeValue;
  committeeId: string | null;
  revokedAt?: Date | null;
}

export interface PermissionResolutionInput {
  accountStatus?: AccountStatusValue;
  systemRole: SystemRoleValue;
  functionalRole: FunctionalRoleValue | null;
  membershipStatus: MembershipStatusValue | null;
  activeCommitteeId: string | null;
  systemRoleGrants: readonly RawPermissionGrant[];
  functionalRoleGrants: readonly RawPermissionGrant[];
  userOverrides: readonly RawUserOverride[];
}

const SCOPE_RANK: Record<PermissionScopeValue, number> = {
  OWN: 1,
  COMMITTEE: 2,
  GLOBAL: 3,
};

function isWiderScope(a: PermissionScopeValue, b: PermissionScopeValue): boolean {
  return SCOPE_RANK[a] > SCOPE_RANK[b];
}

/**
 * Determines whether a permission at the given scope is allowed for a non-ACTIVE member
 * (INACTIVE, ALUMNI, or unlinked STUDENT).
 * Non-ACTIVE members retain only non-operational OWN read/self-service permissions.
 */
function isAllowedForNonActiveMember(
  permissionKey: PermissionKey,
  scope: PermissionScopeValue,
): boolean {
  return getAlumniAllowedScopes(permissionKey).includes(scope);
}

/**
 * Centralized, pure, deterministic Effective Permission Resolution Engine.
 *
 * Resolution order:
 * 1. Reject non-ACTIVE AccountStatus (FROZEN, PENDING_ACTIVATION, SUSPENDED, DISABLED).
 * 2. SUPER_ADMIN bypass -> unrestricted GLOBAL access (only when AccountStatus is ACTIVE).
 * 3. Reject INACTIVE MembershipStatus (frozen membership — no platform access).
 * 4. STUDENT baseline SystemRolePermissions.
 * 5. Active FunctionalRolePermissions (requires ACTIVE membership; committee roles require activeCommitteeId).
 * 6. Active user-level GRANT overrides (non-SuperAdminOnly & allowExternalOverride).
 * 7. Subtract active user-level DENY overrides (DENY takes precedence over inherited/granted permissions).
 * 8. Enforce MembershipStatus restrictions (ALUMNI/unlinked restricted to alumniAllowedScopes).
 */
export function resolveEffectivePermissions(input: PermissionResolutionInput): {
  effectiveGrants: ResolvedPermissionGrant[];
  permissions: PermissionKey[];
  trace: PermissionTraceEntry[];
} {
  const effectiveGrants: ResolvedPermissionGrant[] = [];
  const trace: PermissionTraceEntry[] = [];

  // Step 1-3: AccountStatus gate — FROZEN, PENDING_ACTIVATION, SUSPENDED, DISABLED have ZERO access
  if (input.accountStatus && input.accountStatus !== "ACTIVE") {
    for (const perm of PERMISSION_CATALOG) {
      trace.push({
        key: perm.key,
        allowed: false,
        effectiveScope: null,
        committeeId: null,
        source: null,
        blockedBy: "ACCOUNT_STATUS",
        inheritedFromSystemRole: null,
        inheritedFromFunctionalRole: null,
        externalGrantScope: null,
        externalDenyScope: null,
      });
    }
    return { effectiveGrants, permissions: [], trace };
  }

  // Step 4: SUPER_ADMIN bypass (only for ACTIVE accounts)
  if (input.systemRole === SYSTEM_ROLES.SUPER_ADMIN) {
    for (const perm of PERMISSION_CATALOG) {
      effectiveGrants.push({
        key: perm.key,
        scope: PERMISSION_SCOPES.GLOBAL,
        committeeId: null,
        source: "SUPER_ADMIN",
      });
      trace.push({
        key: perm.key,
        allowed: true,
        effectiveScope: PERMISSION_SCOPES.GLOBAL,
        committeeId: null,
        source: "SUPER_ADMIN",
        blockedBy: "NONE",
        inheritedFromSystemRole: PERMISSION_SCOPES.GLOBAL,
        inheritedFromFunctionalRole: null,
        externalGrantScope: null,
        externalDenyScope: null,
      });
    }
    return {
      effectiveGrants,
      permissions: effectiveGrants.map((g) => g.key),
      trace,
    };
  }

  // Step 5: INACTIVE MembershipStatus is a frozen membership — deny all access (defense-in-depth)
  if (input.membershipStatus === "INACTIVE") {
    for (const perm of PERMISSION_CATALOG) {
      trace.push({
        key: perm.key,
        allowed: false,
        effectiveScope: null,
        committeeId: null,
        source: null,
        blockedBy: "MEMBERSHIP_STATUS",
        inheritedFromSystemRole: null,
        inheritedFromFunctionalRole: null,
        externalGrantScope: null,
        externalDenyScope: null,
      });
    }
    return { effectiveGrants, permissions: [], trace };
  }

  const sysMap = new Map<string, PermissionScopeValue>();
  for (const g of input.systemRoleGrants) {
    sysMap.set(g.permissionKey, g.scope);
  }

  const funcRoleDef = input.functionalRole
    ? FUNCTIONAL_ROLE_BY_KEY.get(input.functionalRole)
    : null;
  const functionalRoleCommitteeValid =
    !funcRoleDef || !funcRoleDef.requiresCommittee || Boolean(input.activeCommitteeId);

  const funcMap = new Map<string, PermissionScopeValue>();
  if (input.functionalRole && functionalRoleCommitteeValid) {
    for (const g of input.functionalRoleGrants) {
      funcMap.set(g.permissionKey, g.scope);
    }
  }

  const activeOverrides = input.userOverrides.filter((o) => !o.revokedAt);
  const grantOverridesByKey = new Map<string, RawUserOverride[]>();
  const denyOverridesByKey = new Map<string, RawUserOverride[]>();

  for (const ov of activeOverrides) {
    if (ov.effect === OVERRIDE_EFFECTS.GRANT) {
      const list = grantOverridesByKey.get(ov.permissionKey) ?? [];
      list.push(ov);
      grantOverridesByKey.set(ov.permissionKey, list);
    } else if (ov.effect === OVERRIDE_EFFECTS.DENY) {
      const list = denyOverridesByKey.get(ov.permissionKey) ?? [];
      list.push(ov);
      denyOverridesByKey.set(ov.permissionKey, list);
    }
  }

  const isActiveMember = input.membershipStatus === "ACTIVE";

  for (const perm of PERMISSION_CATALOG) {
    const sysScope = sysMap.get(perm.key) ?? null;
    const funcScope = funcMap.get(perm.key) ?? null;
    const grants = grantOverridesByKey.get(perm.key) ?? [];
    const denies = denyOverridesByKey.get(perm.key) ?? [];

    const widestExternalGrant = grants.reduce<RawUserOverride | null>(
      (best, cur) => (!best || isWiderScope(cur.scope, best.scope) ? cur : best),
      null,
    );
    const widestExternalDeny = denies.reduce<RawUserOverride | null>(
      (best, cur) => (!best || isWiderScope(cur.scope, best.scope) ? cur : best),
      null,
    );

    // Super Admin only permissions can never be held by STUDENT via Functional Role or External Override
    if (perm.isSuperAdminOnly) {
      trace.push({
        key: perm.key,
        allowed: false,
        effectiveScope: null,
        committeeId: null,
        source: null,
        blockedBy: funcScope || widestExternalGrant ? "SUPER_ADMIN_ONLY" : "NOT_GRANTED",
        inheritedFromSystemRole: sysScope,
        inheritedFromFunctionalRole: funcScope,
        externalGrantScope: widestExternalGrant?.scope ?? null,
        externalDenyScope: widestExternalDeny?.scope ?? null,
      });
      continue;
    }

    // Collect candidate grants from System Role, Functional Role, and valid External GRANT
    type Candidate = {
      scope: PermissionScopeValue;
      committeeId: string | null;
      source: PermissionGrantSource;
    };
    const candidates: Candidate[] = [];

    if (sysScope && perm.allowedScopes.includes(sysScope)) {
      candidates.push({ scope: sysScope, committeeId: null, source: "SYSTEM_ROLE" });
    }

    if (funcScope && perm.allowedScopes.includes(funcScope)) {
      candidates.push({
        scope: funcScope,
        committeeId: funcScope === PERMISSION_SCOPES.COMMITTEE ? input.activeCommitteeId : null,
        source: "FUNCTIONAL_ROLE",
      });
    }

    if (perm.allowExternalOverride) {
      for (const ov of grants) {
        if (!perm.allowedScopes.includes(ov.scope)) continue;
        const resolvedCommittee =
          ov.scope === PERMISSION_SCOPES.COMMITTEE
            ? (ov.committeeId ?? input.activeCommitteeId)
            : null;
        candidates.push({
          scope: ov.scope,
          committeeId: resolvedCommittee,
          source: "EXTERNAL_GRANT",
        });
      }
    }

    if (candidates.length === 0) {
      trace.push({
        key: perm.key,
        allowed: false,
        effectiveScope: null,
        committeeId: null,
        source: null,
        blockedBy: "NOT_GRANTED",
        inheritedFromSystemRole: sysScope,
        inheritedFromFunctionalRole: funcScope,
        externalGrantScope: widestExternalGrant?.scope ?? null,
        externalDenyScope: widestExternalDeny?.scope ?? null,
      });
      continue;
    }

    // Pick widest candidate grant
    const bestCandidate = candidates.reduce<Candidate>(
      (best, cur) => (isWiderScope(cur.scope, best.scope) ? cur : best),
      candidates[0]!,
    );

    // Apply DENY precedence
    const isDenied = denies.some((deny) => {
      if (deny.scope === PERMISSION_SCOPES.GLOBAL) return true;
      if (
        deny.scope === PERMISSION_SCOPES.COMMITTEE &&
        (bestCandidate.scope === PERMISSION_SCOPES.COMMITTEE ||
          bestCandidate.scope === PERMISSION_SCOPES.OWN)
      ) {
        if (!deny.committeeId) return true;
        return deny.committeeId === bestCandidate.committeeId;
      }
      if (deny.scope === PERMISSION_SCOPES.OWN && bestCandidate.scope === PERMISSION_SCOPES.OWN) {
        return true;
      }
      return false;
    });

    if (isDenied) {
      // If DENY was COMMITTEE-scoped and user also had a non-denied OWN grant, check OWN fallback
      const ownFallback = !denies.some(
        (d) => d.scope === PERMISSION_SCOPES.GLOBAL || d.scope === PERMISSION_SCOPES.OWN,
      )
        ? candidates.find((c) => c.scope === PERMISSION_SCOPES.OWN)
        : undefined;

      if (!ownFallback) {
        trace.push({
          key: perm.key,
          allowed: false,
          effectiveScope: null,
          committeeId: null,
          source: bestCandidate.source,
          blockedBy: "EXTERNAL_DENY",
          inheritedFromSystemRole: sysScope,
          inheritedFromFunctionalRole: funcScope,
          externalGrantScope: widestExternalGrant?.scope ?? null,
          externalDenyScope: widestExternalDeny?.scope ?? null,
        });
        continue;
      }

      effectiveGrants.push({
        key: perm.key,
        scope: ownFallback.scope,
        committeeId: null,
        source: ownFallback.source,
      });
      trace.push({
        key: perm.key,
        allowed: true,
        effectiveScope: ownFallback.scope,
        committeeId: null,
        source: ownFallback.source,
        blockedBy: "NONE",
        inheritedFromSystemRole: sysScope,
        inheritedFromFunctionalRole: funcScope,
        externalGrantScope: widestExternalGrant?.scope ?? null,
        externalDenyScope: widestExternalDeny?.scope ?? null,
      });
      continue;
    }

    // MembershipStatus gate for non-ACTIVE members (INACTIVE, ALUMNI, or unlinked STUDENT)
    if (!isActiveMember) {
      // If they have an OWN-scoped non-operational fallback (e.g. from STUDENT baseline), downgrade to OWN
      const ownCandidate = candidates.find(
        (c) => c.scope === PERMISSION_SCOPES.OWN && isAllowedForNonActiveMember(perm.key, c.scope),
      );
      if (ownCandidate) {
        effectiveGrants.push({
          key: perm.key,
          scope: PERMISSION_SCOPES.OWN,
          committeeId: null,
          source: ownCandidate.source,
        });
        trace.push({
          key: perm.key,
          allowed: true,
          effectiveScope: PERMISSION_SCOPES.OWN,
          committeeId: null,
          source: ownCandidate.source,
          blockedBy: "NONE",
          inheritedFromSystemRole: sysScope,
          inheritedFromFunctionalRole: funcScope,
          externalGrantScope: widestExternalGrant?.scope ?? null,
          externalDenyScope: widestExternalDeny?.scope ?? null,
        });
        continue;
      }

      trace.push({
        key: perm.key,
        allowed: false,
        effectiveScope: null,
        committeeId: null,
        source: bestCandidate.source,
        blockedBy: "MEMBERSHIP_STATUS",
        inheritedFromSystemRole: sysScope,
        inheritedFromFunctionalRole: funcScope,
        externalGrantScope: widestExternalGrant?.scope ?? null,
        externalDenyScope: widestExternalDeny?.scope ?? null,
      });
      continue;
    }

    // Committee scope requires a valid committeeId
    if (bestCandidate.scope === PERMISSION_SCOPES.COMMITTEE && !bestCandidate.committeeId) {
      trace.push({
        key: perm.key,
        allowed: false,
        effectiveScope: null,
        committeeId: null,
        source: bestCandidate.source,
        blockedBy: "MISSING_COMMITTEE",
        inheritedFromSystemRole: sysScope,
        inheritedFromFunctionalRole: funcScope,
        externalGrantScope: widestExternalGrant?.scope ?? null,
        externalDenyScope: widestExternalDeny?.scope ?? null,
      });
      continue;
    }

    effectiveGrants.push({
      key: perm.key,
      scope: bestCandidate.scope,
      committeeId: bestCandidate.committeeId,
      source: bestCandidate.source,
    });
    trace.push({
      key: perm.key,
      allowed: true,
      effectiveScope: bestCandidate.scope,
      committeeId: bestCandidate.committeeId,
      source: bestCandidate.source,
      blockedBy: "NONE",
      inheritedFromSystemRole: sysScope,
      inheritedFromFunctionalRole: funcScope,
      externalGrantScope: widestExternalGrant?.scope ?? null,
      externalDenyScope: widestExternalDeny?.scope ?? null,
    });
  }

  return {
    effectiveGrants,
    permissions: effectiveGrants.map((g) => g.key),
    trace,
  };
}

export function isSuperAdmin(
  principal: Pick<AuthPrincipal, "systemRole" | "accountStatus">,
): boolean {
  if (principal.accountStatus && principal.accountStatus !== "ACTIVE") {
    return false;
  }
  return principal.systemRole === SYSTEM_ROLES.SUPER_ADMIN;
}

export function getEffectiveGrant(
  principal: AuthPrincipal,
  permissionKey: PermissionKey,
): ResolvedPermissionGrant | null {
  if (principal.accountStatus && principal.accountStatus !== "ACTIVE") {
    return null;
  }
  if (principal.systemRole === SYSTEM_ROLES.SUPER_ADMIN) {
    return {
      key: permissionKey,
      scope: PERMISSION_SCOPES.GLOBAL,
      committeeId: null,
      source: "SUPER_ADMIN",
    };
  }
  if (principal.membershipStatus === "INACTIVE") {
    return null;
  }
  return principal.effectiveGrants.find((g) => g.key === permissionKey) ?? null;
}

export function getPermissionScope(
  principal: AuthPrincipal,
  permissionKey: PermissionKey,
): PermissionScopeValue | null {
  return getEffectiveGrant(principal, permissionKey)?.scope ?? null;
}

/**
 * Centralized permission & resource-scope check (fails closed).
 */
export function can(
  principal: AuthPrincipal,
  permissionKey: PermissionKey,
  resource?: AuthorizationResource,
): boolean {
  if (principal.accountStatus && principal.accountStatus !== "ACTIVE") {
    return false;
  }

  if (principal.systemRole === SYSTEM_ROLES.SUPER_ADMIN) {
    return true;
  }

  if (principal.membershipStatus === "INACTIVE") {
    return false;
  }

  const grant = getEffectiveGrant(principal, permissionKey);
  if (!grant) {
    return false;
  }

  if (grant.scope === PERMISSION_SCOPES.GLOBAL) {
    return true;
  }

  if (grant.scope === PERMISSION_SCOPES.COMMITTEE) {
    const allowedCommitteeId = grant.committeeId ?? principal.activeCommitteeId;
    if (!allowedCommitteeId) return false;
    if (resource && "committeeId" in resource) {
      if (!resource.committeeId) return false;
      return resource.committeeId === allowedCommitteeId;
    }
    return true;
  }

  // OWN scope
  if (grant.scope === PERMISSION_SCOPES.OWN) {
    if (!resource) return true;
    const hasOwnerCheck =
      resource.ownerUserId !== undefined || resource.ownerMemberId !== undefined;
    if (!hasOwnerCheck) return false;
    if (resource.ownerUserId && resource.ownerUserId === principal.userId) return true;
    if (
      resource.ownerMemberId &&
      principal.memberId &&
      resource.ownerMemberId === principal.memberId
    ) {
      return true;
    }
    return false;
  }

  return false;
}

export const hasPermission = can;

/**
 * Enforces permission + scope server-side and throws AuthorizationError (403) when denied.
 */
export function authorize(
  principal: AuthPrincipal,
  permissionKey: PermissionKey,
  resource?: AuthorizationResource,
): ResolvedPermissionGrant {
  const grant = getEffectiveGrant(principal, permissionKey);
  if (!grant || !can(principal, permissionKey, resource)) {
    throw new AuthorizationError("You do not have permission to perform this action.");
  }
  return grant;
}

export const assertPermission = authorize;

/**
 * Enforces strict SUPER_ADMIN platform boundary.
 */
export function requireSuperAdmin(principal: Pick<AuthPrincipal, "systemRole">): void {
  if (!isSuperAdmin(principal)) {
    throw new AuthorizationError("This action is restricted to Super Administrators.");
  }
}

/**
 * Resolves the database query scope for listing/dashboard endpoints.
 * Ensures COMMITTEE-scoped actors can only query their own active committee,
 * and OWN-scoped actors can only query their own records.
 */
export function resolveQueryScope(
  principal: AuthPrincipal,
  permissionKey: PermissionKey,
): ResolvedQueryScope {
  const grant = authorize(principal, permissionKey);

  if (grant.scope === PERMISSION_SCOPES.GLOBAL) {
    return { mode: "GLOBAL" };
  }

  if (grant.scope === PERMISSION_SCOPES.COMMITTEE) {
    const committeeId = grant.committeeId ?? principal.activeCommitteeId;
    if (!committeeId) {
      throw new AuthorizationError("Active committee assignment is required for this operation.");
    }
    return { mode: "COMMITTEE", committeeId };
  }

  return { mode: "OWN", userId: principal.userId, memberId: principal.memberId };
}

/**
 * Validates security boundaries for a user-level External Permission override.
 */
export function assertValidExternalOverride(params: {
  permissionKey: string;
  effect: OverrideEffectValue;
  scope: PermissionScopeValue;
  committeeId?: string | null;
}): void {
  const def = PERMISSION_BY_KEY.get(params.permissionKey as PermissionKey);
  if (!def) {
    throw new ValidationError(`Unknown permission key: ${params.permissionKey}`);
  }

  if (def.isSuperAdminOnly || !def.allowExternalOverride) {
    throw new AuthorizationError(
      `Permission "${def.key}" is restricted to SUPER_ADMIN and cannot be assigned via External Permission overrides.`,
    );
  }

  if (!def.allowedScopes.includes(params.scope)) {
    throw new ValidationError(
      `Scope "${params.scope}" is not valid for permission "${def.key}". Allowed scopes: ${def.allowedScopes.join(", ")}.`,
    );
  }

  if (params.scope === PERMISSION_SCOPES.COMMITTEE) {
    if (!params.committeeId || params.committeeId.trim().length === 0) {
      throw new ValidationError(
        `Scope "COMMITTEE" for permission "${def.key}" requires a valid target committeeId.`,
      );
    }
  } else if (params.committeeId && params.committeeId.trim().length > 0) {
    throw new ValidationError(
      `Scope "${params.scope}" for permission "${def.key}" must not specify a committeeId.`,
    );
  }
}

/**
 * Validates security boundaries for a Functional Role permission assignment.
 */
export function assertValidFunctionalRolePermission(params: {
  permissionKey: string;
  scope: PermissionScopeValue;
}): void {
  const def = PERMISSION_BY_KEY.get(params.permissionKey as PermissionKey);
  if (!def) {
    throw new ValidationError(`Unknown permission key: ${params.permissionKey}`);
  }

  if (def.isSuperAdminOnly) {
    throw new AuthorizationError(
      `Permission "${def.key}" is restricted to SUPER_ADMIN and cannot be assigned to a Functional Role.`,
    );
  }

  if (!def.allowedScopes.includes(params.scope)) {
    throw new ValidationError(
      `Scope "${params.scope}" is not valid for permission "${def.key}". Allowed scopes: ${def.allowedScopes.join(", ")}.`,
    );
  }
}

import { describe, expect, it, vi } from "vitest";
import { AuthorizationError, ValidationError } from "@/lib/errors";
import {
  assertPermission,
  assertValidExternalOverride,
  assertValidFunctionalRolePermission,
  can,
  FUNCTIONAL_ROLE_CATALOG,
  FUNCTIONAL_ROLES,
  getAlumniAllowedScopes,
  OVERRIDE_EFFECTS,
  PERMISSIONS,
  PERMISSION_SCOPES,
  requireSuperAdmin,
  resolveEffectivePermissions,
  resolveQueryScope,
  STUDENT_BASE_GRANTS,
  SYSTEM_ROLES,
  type AccountStatusValue,
  type AuthPrincipal,
} from "@/modules/rbac";

function makePrincipal(
  opts: Partial<AuthPrincipal> & {
    accountStatus?: AccountStatusValue;
    systemRole: AuthPrincipal["systemRole"];
    functionalRole?: AuthPrincipal["functionalRole"];
    membershipStatus?: AuthPrincipal["membershipStatus"];
    activeCommitteeId?: string | null;
    functionalRoleGrants?: { permissionKey: string; scope: "GLOBAL" | "COMMITTEE" | "OWN" }[];
    userOverrides?: {
      permissionKey: string;
      effect: "GRANT" | "DENY";
      scope: "GLOBAL" | "COMMITTEE" | "OWN";
      committeeId: string | null;
      revokedAt?: Date | null;
    }[];
  },
): AuthPrincipal {
  const accountStatus = opts.accountStatus ?? "ACTIVE";
  const resolved = resolveEffectivePermissions({
    accountStatus,
    systemRole: opts.systemRole,
    functionalRole: opts.functionalRole ?? null,
    membershipStatus: opts.membershipStatus ?? null,
    activeCommitteeId: opts.activeCommitteeId ?? null,
    systemRoleGrants: STUDENT_BASE_GRANTS.map((g) => ({
      permissionKey: g.key,
      scope: g.scope,
    })),
    functionalRoleGrants: opts.functionalRoleGrants ?? [],
    userOverrides: opts.userOverrides ?? [],
  });

  return {
    userId: opts.userId ?? "u-test",
    username: opts.username ?? "tester",
    displayName: opts.displayName ?? "Tester",
    accountStatus,
    systemRole: opts.systemRole,
    functionalRole: opts.functionalRole ?? null,
    membershipStatus: opts.membershipStatus ?? null,
    memberId: opts.memberId ?? "m-test",
    activeCommitteeId: opts.activeCommitteeId ?? null,
    effectiveGrants: resolved.effectiveGrants,
    permissions: resolved.permissions,
  };
}

describe("RBAC Refactor — Canonical System Roles & Functional Roles", () => {
  it("defines exactly TWO System Roles (SUPER_ADMIN and STUDENT) and FIVE Functional Roles (no TEAM_LEADER)", () => {
    expect(Object.values(SYSTEM_ROLES).sort()).toEqual(["STUDENT", "SUPER_ADMIN"]);
    expect(Object.values(FUNCTIONAL_ROLES).sort()).toEqual([
      "BOARD_HEAD",
      "BOARD_VICE_HEAD",
      "COMMITTEE_HEAD",
      "COMMITTEE_MEMBER",
      "COMMITTEE_VICE_HEAD",
    ]);
    expect(FUNCTIONAL_ROLE_CATALOG).toHaveLength(5);
    expect(Object.values(FUNCTIONAL_ROLES)).not.toContain("TEAM_LEADER");
  });

  it("SUPER_ADMIN has unrestricted authority, independent of Functional Role, and is immune to DENY overrides and MembershipStatus", () => {
    const superAdmin = makePrincipal({
      systemRole: SYSTEM_ROLES.SUPER_ADMIN,
      functionalRole: null,
      membershipStatus: "INACTIVE",
      userOverrides: [
        {
          permissionKey: PERMISSIONS.MEMBERS_DIRECTORY_VIEW,
          effect: OVERRIDE_EFFECTS.DENY,
          scope: PERMISSION_SCOPES.GLOBAL,
          committeeId: null,
        },
      ],
    });

    expect(can(superAdmin, PERMISSIONS.SYSTEM_ROLES_MANAGE)).toBe(true);
    expect(can(superAdmin, PERMISSIONS.MEMBERS_DIRECTORY_VIEW)).toBe(true);
    expect(can(superAdmin, PERMISSIONS.TASKS_CREATE, { committeeId: "any-committee" })).toBe(true);
    expect(() => requireSuperAdmin(superAdmin)).not.toThrow();
    expect(resolveQueryScope(superAdmin, PERMISSIONS.MEMBERS_DIRECTORY_VIEW)).toEqual({
      mode: "GLOBAL",
    });
  });

  it("STUDENT without Functional Role only receives OWN self-service permissions and cannot access admin routes", () => {
    const student = makePrincipal({
      userId: "u-student-1",
      systemRole: SYSTEM_ROLES.STUDENT,
      functionalRole: null,
      membershipStatus: "ACTIVE",
    });

    expect(can(student, PERMISSIONS.PROFILE_OWN_VIEW, { ownerUserId: "u-student-1" })).toBe(true);
    expect(can(student, PERMISSIONS.PROFILE_OWN_VIEW, { ownerUserId: "u-other" })).toBe(false);
    expect(can(student, PERMISSIONS.ADMIN_DASHBOARD_VIEW)).toBe(false);
    expect(can(student, PERMISSIONS.MEMBERS_DIRECTORY_VIEW)).toBe(false);
    expect(() => assertPermission(student, PERMISSIONS.ADMIN_DASHBOARD_VIEW)).toThrow(
      AuthorizationError,
    );
  });
});

describe("RBAC Refactor — Dynamic Functional Roles & Scope Isolation (IDOR Protection)", () => {
  it("resolves COMMITTEE-scoped Functional Role permissions strictly to the user's active committee", () => {
    const committeeHead = makePrincipal({
      userId: "u-head-it",
      systemRole: SYSTEM_ROLES.STUDENT,
      functionalRole: FUNCTIONAL_ROLES.COMMITTEE_HEAD,
      membershipStatus: "ACTIVE",
      activeCommitteeId: "comm-it",
      functionalRoleGrants: [
        { permissionKey: PERMISSIONS.MEMBERS_DIRECTORY_VIEW, scope: "COMMITTEE" },
        { permissionKey: PERMISSIONS.TASKS_CREATE, scope: "COMMITTEE" },
      ],
    });

    expect(can(committeeHead, PERMISSIONS.TASKS_CREATE, { committeeId: "comm-it" })).toBe(true);
    // Forged cross-committee request MUST fail closed
    expect(can(committeeHead, PERMISSIONS.TASKS_CREATE, { committeeId: "comm-hr" })).toBe(false);
    expect(() =>
      assertPermission(committeeHead, PERMISSIONS.TASKS_CREATE, { committeeId: "comm-hr" }),
    ).toThrow(AuthorizationError);

    expect(resolveQueryScope(committeeHead, PERMISSIONS.MEMBERS_DIRECTORY_VIEW)).toEqual({
      mode: "COMMITTEE",
      committeeId: "comm-it",
    });
  });

  it("immediately reflects dynamic scope changes on a Functional Role (COMMITTEE -> GLOBAL or removed)", () => {
    const withGlobal = makePrincipal({
      systemRole: SYSTEM_ROLES.STUDENT,
      functionalRole: FUNCTIONAL_ROLES.COMMITTEE_HEAD,
      membershipStatus: "ACTIVE",
      activeCommitteeId: "comm-it",
      functionalRoleGrants: [{ permissionKey: PERMISSIONS.POINTS_VIEW, scope: "GLOBAL" }],
    });
    expect(can(withGlobal, PERMISSIONS.POINTS_VIEW, { committeeId: "comm-hr" })).toBe(true);

    const afterRemoval = makePrincipal({
      systemRole: SYSTEM_ROLES.STUDENT,
      functionalRole: FUNCTIONAL_ROLES.COMMITTEE_HEAD,
      membershipStatus: "ACTIVE",
      activeCommitteeId: "comm-it",
      functionalRoleGrants: [],
    });
    expect(can(afterRemoval, PERMISSIONS.POINTS_VIEW, { committeeId: "comm-it" })).toBe(false);
  });
});

describe("RBAC Refactor — User-Level External Permission Overrides (GRANT / DENY)", () => {
  it("applies External GRANT to a single user without affecting their Functional Role", () => {
    const viceHead = makePrincipal({
      userId: "u-vice",
      systemRole: SYSTEM_ROLES.STUDENT,
      functionalRole: FUNCTIONAL_ROLES.COMMITTEE_VICE_HEAD,
      membershipStatus: "ACTIVE",
      activeCommitteeId: "comm-it",
      functionalRoleGrants: [],
      userOverrides: [
        {
          permissionKey: PERMISSIONS.EVENTS_CREATE,
          effect: OVERRIDE_EFFECTS.GRANT,
          scope: PERMISSION_SCOPES.COMMITTEE,
          committeeId: "comm-it",
        },
      ],
    });

    expect(can(viceHead, PERMISSIONS.EVENTS_CREATE, { committeeId: "comm-it" })).toBe(true);
    expect(can(viceHead, PERMISSIONS.EVENTS_CREATE, { committeeId: "comm-pr" })).toBe(false);
  });

  it("enforces External DENY precedence over Functional Role grants and restores access upon revocation", () => {
    const headWithDeny = makePrincipal({
      userId: "u-head",
      systemRole: SYSTEM_ROLES.STUDENT,
      functionalRole: FUNCTIONAL_ROLES.COMMITTEE_HEAD,
      membershipStatus: "ACTIVE",
      activeCommitteeId: "comm-it",
      functionalRoleGrants: [{ permissionKey: PERMISSIONS.TASKS_CREATE, scope: "COMMITTEE" }],
      userOverrides: [
        {
          permissionKey: PERMISSIONS.TASKS_CREATE,
          effect: OVERRIDE_EFFECTS.DENY,
          scope: PERMISSION_SCOPES.COMMITTEE,
          committeeId: "comm-it",
        },
      ],
    });
    expect(can(headWithDeny, PERMISSIONS.TASKS_CREATE, { committeeId: "comm-it" })).toBe(false);

    // Revoked override is ignored, restoring inherited Functional Role permission
    const headAfterRevoke = makePrincipal({
      userId: "u-head",
      systemRole: SYSTEM_ROLES.STUDENT,
      functionalRole: FUNCTIONAL_ROLES.COMMITTEE_HEAD,
      membershipStatus: "ACTIVE",
      activeCommitteeId: "comm-it",
      functionalRoleGrants: [{ permissionKey: PERMISSIONS.TASKS_CREATE, scope: "COMMITTEE" }],
      userOverrides: [
        {
          permissionKey: PERMISSIONS.TASKS_CREATE,
          effect: OVERRIDE_EFFECTS.DENY,
          scope: PERMISSION_SCOPES.COMMITTEE,
          committeeId: "comm-it",
          revokedAt: new Date(),
        },
      ],
    });
    expect(can(headAfterRevoke, PERMISSIONS.TASKS_CREATE, { committeeId: "comm-it" })).toBe(true);
  });

  it("blocks assigning SUPER_ADMIN-only permissions via External Override or Functional Role", () => {
    expect(() =>
      assertValidExternalOverride({
        permissionKey: PERMISSIONS.SYSTEM_ROLES_MANAGE,
        effect: "GRANT",
        scope: "GLOBAL",
        committeeId: null,
      }),
    ).toThrow(AuthorizationError);

    expect(() =>
      assertValidFunctionalRolePermission({
        permissionKey: PERMISSIONS.SYSTEM_EXTERNAL_PERMISSIONS_MANAGE,
        scope: "GLOBAL",
      }),
    ).toThrow(AuthorizationError);
  });
});

describe("RBAC Refactor — Account Status (FROZEN / PENDING_ACTIVATION) vs MembershipStatus (ACTIVE / INACTIVE / ALUMNI)", () => {
  it("FROZEN and PENDING_ACTIVATION accounts have ZERO access regardless of Functional Role or External GRANT", () => {
    for (const accountStatus of ["FROZEN", "PENDING_ACTIVATION"] as const) {
      const blocked = makePrincipal({
        userId: "u-frozen",
        accountStatus,
        systemRole: SYSTEM_ROLES.STUDENT,
        functionalRole: FUNCTIONAL_ROLES.BOARD_HEAD,
        membershipStatus: "ACTIVE",
        activeCommitteeId: "comm-it",
        functionalRoleGrants: [
          { permissionKey: PERMISSIONS.TASKS_CREATE, scope: "GLOBAL" },
          { permissionKey: PERMISSIONS.POINTS_VIEW, scope: "GLOBAL" },
        ],
        userOverrides: [
          {
            permissionKey: PERMISSIONS.EVENTS_CREATE,
            effect: OVERRIDE_EFFECTS.GRANT,
            scope: PERMISSION_SCOPES.GLOBAL,
            committeeId: null,
          },
        ],
      });

      expect(blocked.permissions).toHaveLength(0);
      expect(can(blocked, PERMISSIONS.PROFILE_OWN_VIEW, { ownerUserId: "u-frozen" })).toBe(false);
      expect(can(blocked, PERMISSIONS.POINTS_VIEW, { ownerUserId: "u-frozen" })).toBe(false);
      expect(can(blocked, PERMISSIONS.TASKS_CREATE)).toBe(false);
      expect(can(blocked, PERMISSIONS.EVENTS_CREATE)).toBe(false);
      expect(() => assertPermission(blocked, PERMISSIONS.PROFILE_OWN_VIEW)).toThrow(
        AuthorizationError,
      );
    }
  });

  it("INACTIVE membership is completely blocked from all platform access (even OWN reads and External GRANT)", () => {
    const inactive = makePrincipal({
      userId: "u-inactive",
      accountStatus: "FROZEN",
      systemRole: SYSTEM_ROLES.STUDENT,
      functionalRole: FUNCTIONAL_ROLES.COMMITTEE_HEAD,
      membershipStatus: "INACTIVE",
      activeCommitteeId: "comm-it",
      functionalRoleGrants: [{ permissionKey: PERMISSIONS.TASKS_CREATE, scope: "COMMITTEE" }],
      userOverrides: [
        {
          permissionKey: PERMISSIONS.EVENTS_CREATE,
          effect: OVERRIDE_EFFECTS.GRANT,
          scope: PERMISSION_SCOPES.GLOBAL,
          committeeId: null,
        },
      ],
    });

    expect(can(inactive, PERMISSIONS.PROFILE_OWN_VIEW, { ownerUserId: "u-inactive" })).toBe(false);
    expect(can(inactive, PERMISSIONS.POINTS_VIEW, { ownerUserId: "u-inactive" })).toBe(false);
    expect(can(inactive, PERMISSIONS.TASKS_CREATE, { committeeId: "comm-it" })).toBe(false);
    expect(can(inactive, PERMISSIONS.EVENTS_CREATE)).toBe(false);
  });

  it("ALUMNI (with ACTIVE account) retains OWN historical read access only, while denied operational OWN/COMMITTEE/GLOBAL actions even with External GRANT", () => {
    const alumni = makePrincipal({
      userId: "u-alumni",
      accountStatus: "ACTIVE",
      systemRole: SYSTEM_ROLES.STUDENT,
      functionalRole: FUNCTIONAL_ROLES.COMMITTEE_HEAD,
      membershipStatus: "ALUMNI",
      activeCommitteeId: "comm-it",
      functionalRoleGrants: [
        { permissionKey: PERMISSIONS.TASKS_CREATE, scope: "COMMITTEE" },
        { permissionKey: PERMISSIONS.TASKS_VIEW, scope: "COMMITTEE" },
        { permissionKey: PERMISSIONS.POINTS_VIEW, scope: "COMMITTEE" },
        { permissionKey: PERMISSIONS.TASKS_SUBMIT_OWN, scope: "OWN" },
        { permissionKey: PERMISSIONS.EVENTS_REGISTER_SELF, scope: "OWN" },
        { permissionKey: PERMISSIONS.COMPETITIONS_PARTICIPATE, scope: "OWN" },
      ],
      userOverrides: [
        {
          permissionKey: PERMISSIONS.EVENTS_CREATE,
          effect: OVERRIDE_EFFECTS.GRANT,
          scope: PERMISSION_SCOPES.GLOBAL,
          committeeId: null,
        },
      ],
    });

    // Operational permissions (including OWN operational actions) MUST be denied
    expect(can(alumni, PERMISSIONS.TASKS_CREATE, { committeeId: "comm-it" })).toBe(false);
    expect(can(alumni, PERMISSIONS.EVENTS_CREATE)).toBe(false);
    expect(can(alumni, PERMISSIONS.TASKS_SUBMIT_OWN, { ownerUserId: "u-alumni" })).toBe(false);
    expect(can(alumni, PERMISSIONS.EVENTS_REGISTER_SELF, { ownerUserId: "u-alumni" })).toBe(false);
    expect(can(alumni, PERMISSIONS.COMPETITIONS_PARTICIPATE, { ownerUserId: "u-alumni" })).toBe(
      false,
    );
    expect(getAlumniAllowedScopes(PERMISSIONS.TASKS_SUBMIT_OWN)).toEqual([]);
    expect(getAlumniAllowedScopes(PERMISSIONS.POINTS_VIEW)).toEqual(["OWN"]);

    // COMMITTEE scope on multi-scope view permissions is downgraded to OWN only
    expect(can(alumni, PERMISSIONS.POINTS_VIEW, { committeeId: "comm-it" })).toBe(false);
    expect(can(alumni, PERMISSIONS.TASKS_VIEW, { committeeId: "comm-it" })).toBe(false);

    // Non-operational OWN historical read access remains allowed
    expect(can(alumni, PERMISSIONS.POINTS_VIEW, { ownerUserId: "u-alumni" })).toBe(true);
    expect(can(alumni, PERMISSIONS.ACHIEVEMENTS_VIEW, { ownerUserId: "u-alumni" })).toBe(true);
    expect(can(alumni, PERMISSIONS.TASKS_VIEW, { ownerUserId: "u-alumni" })).toBe(true);
    expect(can(alumni, PERMISSIONS.COMPETITIONS_VIEW, { ownerUserId: "u-alumni" })).toBe(true);
    expect(can(alumni, PERMISSIONS.PROFILE_OWN_VIEW, { ownerUserId: "u-alumni" })).toBe(true);

    // Cannot view another user's records
    expect(can(alumni, PERMISSIONS.POINTS_VIEW, { ownerUserId: "u-other" })).toBe(false);
  });

  it("enforces strict committeeId validation on External Permission overrides (COMMITTEE requires committeeId; GLOBAL/OWN forbid it)", () => {
    expect(() =>
      assertValidExternalOverride({
        permissionKey: PERMISSIONS.TASKS_CREATE,
        effect: "GRANT",
        scope: "COMMITTEE",
        committeeId: null,
      }),
    ).toThrow(ValidationError);

    expect(() =>
      assertValidExternalOverride({
        permissionKey: PERMISSIONS.TASKS_CREATE,
        effect: "GRANT",
        scope: "GLOBAL",
        committeeId: "comm-it",
      }),
    ).toThrow(ValidationError);

    expect(() =>
      assertValidExternalOverride({
        permissionKey: PERMISSIONS.TASKS_CREATE,
        effect: "GRANT",
        scope: "COMMITTEE",
        committeeId: "comm-it",
      }),
    ).not.toThrow();
  });
});

describe("RBAC Refactor — Non-Destructive Idempotent Seeder", () => {
  it("seeds initial defaults only once and skips overwriting Functional Role customizations when RbacSeedVersion exists", async () => {
    const { syncRbacCatalog } = await import("@/modules/rbac/services/rbac-seed.service");

    const createManySystemPerms = vi.fn().mockResolvedValue({ count: 10 });
    const createManyFunctionalPerms = vi.fn().mockResolvedValue({ count: 100 });
    const createSeedVersion = vi.fn().mockResolvedValue({ id: "v1" });
    const fakePrisma: Record<string, unknown> = {
      permission: {
        upsert: vi
          .fn()
          .mockImplementation(({ create }) =>
            Promise.resolve({ id: `perm-${create.key}`, key: create.key }),
          ),
      },
      functionalRole: {
        upsert: vi
          .fn()
          .mockImplementation(({ create }) =>
            Promise.resolve({ id: `role-${create.key}`, key: create.key }),
          ),
      },
      systemRolePermission: {
        createMany: createManySystemPerms,
      },
      rbacSeedVersion: {
        findUnique: vi
          .fn()
          .mockResolvedValueOnce(null) // 1st run: not seeded yet
          .mockResolvedValueOnce({ versionKey: "rbac_initial_defaults_v1" }), // 2nd run: already seeded
        create: createSeedVersion,
      },
      functionalRolePermission: {
        createMany: createManyFunctionalPerms,
      },
    };
    const txSpy = vi
      .fn()
      .mockImplementation(async (cb: (tx: unknown) => Promise<unknown>) => cb(fakePrisma));
    fakePrisma.$transaction = txSpy;

    // First run seeds defaults via bulk createMany with skipDuplicates and explicit tx options
    const first = await syncRbacCatalog(fakePrisma as never);
    expect(first.defaultsApplied).toBe(true);
    expect(txSpy).toHaveBeenCalledWith(expect.any(Function), { maxWait: 5000, timeout: 12000 });
    expect(createManySystemPerms).toHaveBeenCalledWith(
      expect.objectContaining({ skipDuplicates: true }),
    );
    expect(createManyFunctionalPerms).toHaveBeenCalledWith(
      expect.objectContaining({ skipDuplicates: true }),
    );
    expect(createSeedVersion).toHaveBeenCalledTimes(1);

    // Second run MUST NOT re-apply defaults or overwrite Super Admin customizations
    createManySystemPerms.mockClear();
    createManyFunctionalPerms.mockClear();
    const second = await syncRbacCatalog(fakePrisma as never);
    expect(second.defaultsApplied).toBe(false);
    expect(createManySystemPerms).not.toHaveBeenCalled();
    expect(createManyFunctionalPerms).not.toHaveBeenCalled();
  });
});

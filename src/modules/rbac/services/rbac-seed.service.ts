import crypto from "node:crypto";
import {
  type FunctionalRoleKey,
  type PermissionScope,
  type PrismaClient,
  SystemRole,
} from "@/generated/prisma/client";
import {
  FUNCTIONAL_ROLE_CATALOG,
  getAlumniAllowedScopes,
  PERMISSION_CATALOG,
  RBAC_INITIAL_SEED_VERSION,
  STUDENT_BASE_GRANTS,
} from "../constants/permissions";

/**
 * Computes a deterministic checksum for the initial RBAC defaults version.
 */
function computeDefaultsChecksum(): string {
  const payload = JSON.stringify({
    version: RBAC_INITIAL_SEED_VERSION,
    student: STUDENT_BASE_GRANTS,
    functional: FUNCTIONAL_ROLE_CATALOG.map((r) => ({ key: r.key, grants: r.defaultGrants })),
  });
  return crypto.createHash("sha256").update(payload).digest("hex");
}

/**
 * Idempotent, NON-DESTRUCTIVE RBAC Seeder.
 *
 * 1. Always synchronizes Permission catalog metadata and the 5 predefined Functional Role definitions.
 * 2. Applies default SystemRolePermission (STUDENT baseline) and FunctionalRolePermission mappings
 *    ONLY ONCE (tracked via `rbac_seed_versions`).
 * 3. Subsequent seed executions NEVER restore permissions removed by SUPER_ADMIN, NEVER overwrite
 *    customized scopes, and NEVER touch UserPermissionOverride records.
 */
export async function syncRbacCatalog(client: PrismaClient): Promise<{
  defaultsApplied: boolean;
  permissionCount: number;
  functionalRoleCount: number;
}> {
  const permissionIdByKey = new Map<string, string>();

  // 1. Upsert Permission Catalog metadata (safe on every run)
  for (const perm of PERMISSION_CATALOG) {
    const record = await client.permission.upsert({
      where: { key: perm.key },
      update: {
        module: perm.module,
        nameEn: perm.nameEn,
        nameAr: perm.nameAr,
        descriptionEn: perm.descriptionEn,
        descriptionAr: perm.descriptionAr,
        allowedScopes: [...perm.allowedScopes] as PermissionScope[],
        alumniAllowedScopes: [...getAlumniAllowedScopes(perm.key)] as PermissionScope[],
        isSuperAdminOnly: perm.isSuperAdminOnly,
        allowExternalOverride: perm.allowExternalOverride,
        isOperational: perm.isOperational,
        isActive: true,
      },
      create: {
        key: perm.key,
        module: perm.module,
        nameEn: perm.nameEn,
        nameAr: perm.nameAr,
        descriptionEn: perm.descriptionEn,
        descriptionAr: perm.descriptionAr,
        allowedScopes: [...perm.allowedScopes] as PermissionScope[],
        alumniAllowedScopes: [...getAlumniAllowedScopes(perm.key)] as PermissionScope[],
        isSuperAdminOnly: perm.isSuperAdminOnly,
        allowExternalOverride: perm.allowExternalOverride,
        isOperational: perm.isOperational,
        isActive: true,
      },
    });
    permissionIdByKey.set(perm.key, record.id);
  }

  // 2. Upsert the 5 predefined Functional Roles (metadata only)
  const functionalRoleIdByKey = new Map<string, string>();
  for (const roleDef of FUNCTIONAL_ROLE_CATALOG) {
    const role = await client.functionalRole.upsert({
      where: { key: roleDef.key as FunctionalRoleKey },
      update: {
        nameEn: roleDef.nameEn,
        nameAr: roleDef.nameAr,
        descriptionEn: roleDef.descriptionEn,
        descriptionAr: roleDef.descriptionAr,
        requiresCommittee: roleDef.requiresCommittee,
        isSingleOccupant: roleDef.isSingleOccupant,
        sortOrder: roleDef.sortOrder,
      },
      create: {
        key: roleDef.key as FunctionalRoleKey,
        nameEn: roleDef.nameEn,
        nameAr: roleDef.nameAr,
        descriptionEn: roleDef.descriptionEn,
        descriptionAr: roleDef.descriptionAr,
        requiresCommittee: roleDef.requiresCommittee,
        isSingleOccupant: roleDef.isSingleOccupant,
        sortOrder: roleDef.sortOrder,
      },
    });
    functionalRoleIdByKey.set(roleDef.key, role.id);
  }

  // 3. Check RbacSeedVersion — apply default mappings ONLY ONCE to preserve Super Admin customizations
  const existingVersion = await client.rbacSeedVersion.findUnique({
    where: { versionKey: RBAC_INITIAL_SEED_VERSION },
  });

  if (existingVersion) {
    return {
      defaultsApplied: false,
      permissionCount: permissionIdByKey.size,
      functionalRoleCount: functionalRoleIdByKey.size,
    };
  }

  // Pre-build bulk insert payloads outside the interactive transaction
  const studentRolePermissionsData: {
    systemRole: SystemRole;
    permissionId: string;
    scope: PermissionScope;
  }[] = [];
  for (const grant of STUDENT_BASE_GRANTS) {
    const permissionId = permissionIdByKey.get(grant.key);
    if (!permissionId) continue;
    studentRolePermissionsData.push({
      systemRole: SystemRole.STUDENT,
      permissionId,
      scope: grant.scope as PermissionScope,
    });
  }

  const functionalRolePermissionsData: {
    functionalRoleId: string;
    permissionId: string;
    scope: PermissionScope;
  }[] = [];
  for (const roleDef of FUNCTIONAL_ROLE_CATALOG) {
    const functionalRoleId = functionalRoleIdByKey.get(roleDef.key);
    if (!functionalRoleId) continue;

    for (const grant of roleDef.defaultGrants) {
      const permissionId = permissionIdByKey.get(grant.key);
      if (!permissionId) continue;
      functionalRolePermissionsData.push({
        functionalRoleId,
        permissionId,
        scope: grant.scope as PermissionScope,
      });
    }
  }

  const checksum = computeDefaultsChecksum();

  await client.$transaction(
    async (tx) => {
      // 3a. Bulk-insert STUDENT baseline SystemRolePermission rows (non-destructive)
      if (studentRolePermissionsData.length > 0) {
        await tx.systemRolePermission.createMany({
          data: studentRolePermissionsData,
          skipDuplicates: true,
        });
      }

      // 3b. Bulk-insert initial default FunctionalRolePermission rows (non-destructive)
      if (functionalRolePermissionsData.length > 0) {
        await tx.functionalRolePermission.createMany({
          data: functionalRolePermissionsData,
          skipDuplicates: true,
        });
      }

      // 3c. Mark initial defaults version as applied ONLY after both bulk inserts succeed
      await tx.rbacSeedVersion.create({
        data: {
          versionKey: RBAC_INITIAL_SEED_VERSION,
          checksum,
          notes: "Initial canonical RBAC defaults for STUDENT and 5 Functional Roles.",
        },
      });
    },
    {
      maxWait: 5000,
      timeout: 12000,
    },
  );

  return {
    defaultsApplied: true,
    permissionCount: permissionIdByKey.size,
    functionalRoleCount: functionalRoleIdByKey.size,
  };
}

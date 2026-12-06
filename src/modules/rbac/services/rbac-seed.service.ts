import { type PrismaClient } from "@/generated/prisma/client";
import { PERMISSION_CATALOG, ROLE_CATALOG } from "../constants/permissions";

/**
 * Idempotently seeds baseline RBAC roles, permissions, and default role-permission grants.
 * Safe to run repeatedly; preserves any custom permissions added later by SYSTEM_ADMIN.
 */
export async function syncRbacCatalog(client: PrismaClient): Promise<void> {
  const permissionIdByKey = new Map<string, string>();

  for (const perm of PERMISSION_CATALOG) {
    const record = await client.permission.upsert({
      where: { key: perm.key },
      update: {
        module: perm.module,
        resource: perm.resource,
        action: perm.action,
        scope: perm.scope,
        descriptionEn: perm.descriptionEn,
        descriptionAr: perm.descriptionAr,
      },
      create: {
        key: perm.key,
        module: perm.module,
        resource: perm.resource,
        action: perm.action,
        scope: perm.scope,
        descriptionEn: perm.descriptionEn,
        descriptionAr: perm.descriptionAr,
      },
    });
    permissionIdByKey.set(perm.key, record.id);
  }

  for (const roleDef of ROLE_CATALOG) {
    const role = await client.role.upsert({
      where: { key: roleDef.key },
      update: {
        nameEn: roleDef.nameEn,
        nameAr: roleDef.nameAr,
        descriptionEn: roleDef.descriptionEn,
        descriptionAr: roleDef.descriptionAr,
        isSystem: roleDef.isSystem,
      },
      create: {
        key: roleDef.key,
        nameEn: roleDef.nameEn,
        nameAr: roleDef.nameAr,
        descriptionEn: roleDef.descriptionEn,
        descriptionAr: roleDef.descriptionAr,
        isSystem: roleDef.isSystem,
      },
    });

    for (const permKey of roleDef.defaultPermissions) {
      const permissionId = permissionIdByKey.get(permKey);
      if (!permissionId) continue;

      await client.rolePermission.upsert({
        where: {
          roleId_permissionId: {
            roleId: role.id,
            permissionId,
          },
        },
        update: {},
        create: {
          roleId: role.id,
          permissionId,
        },
      });
    }
  }
}

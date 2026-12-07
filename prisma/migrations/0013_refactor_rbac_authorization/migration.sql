-- ROBO Ecosystem — Complete RBAC & Authorization Refactor Migration (0013)
-- Replaces legacy Role / RolePermission / UserRole / LeadershipAssignment with:
--   1. Canonical SystemRole (SUPER_ADMIN, STUDENT) on users + system_role_permissions
--   2. Five predefined FunctionalRoleKey roles (functional_roles, functional_role_permissions, functional_role_assignments)
--   3. Normalized Permission Catalog with allowed_scopes, is_super_admin_only, allow_external_override, is_operational
--   4. User-level External Permission overrides (user_permission_overrides) with GRANT / DENY & revocation history
--   5. Non-destructive idempotent seeder tracking (rbac_seed_versions)
--   6. RecruitmentApplication.onboarded_user_id link

-- 1. Drop legacy RBAC and Leadership tables
DROP TABLE IF EXISTS "user_roles" CASCADE;
DROP TABLE IF EXISTS "role_permissions" CASCADE;
DROP TABLE IF EXISTS "roles" CASCADE;
DROP TABLE IF EXISTS "permissions" CASCADE;
DROP TABLE IF EXISTS "leadership_assignments" CASCADE;
DROP TYPE IF EXISTS "leadership_position" CASCADE;

-- 2. Create canonical enums & add FROZEN to account_status
ALTER TYPE "account_status" ADD VALUE IF NOT EXISTS 'FROZEN';
CREATE TYPE "system_role" AS ENUM ('SUPER_ADMIN', 'STUDENT');
CREATE TYPE "functional_role_key" AS ENUM (
  'BOARD_HEAD',
  'BOARD_VICE_HEAD',
  'COMMITTEE_HEAD',
  'COMMITTEE_VICE_HEAD',
  'COMMITTEE_MEMBER'
);
CREATE TYPE "permission_scope" AS ENUM ('GLOBAL', 'COMMITTEE', 'OWN');
CREATE TYPE "permission_override_effect" AS ENUM ('GRANT', 'DENY');

-- 3. Add system_role column and index on users
ALTER TABLE "users" ADD COLUMN "system_role" "system_role" NOT NULL DEFAULT 'STUDENT';
CREATE INDEX "users_system_role_status_idx" ON "users"("system_role", "status");

-- 4. Add onboarded_user_id on recruitment_applications
ALTER TABLE "recruitment_applications" ADD COLUMN "onboarded_user_id" UUID;
CREATE UNIQUE INDEX "recruitment_applications_onboarded_user_id_key" ON "recruitment_applications"("onboarded_user_id");

-- 5. Create normalized permissions catalog
CREATE TABLE "permissions" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "key" VARCHAR(128) NOT NULL,
  "module" VARCHAR(48) NOT NULL,
  "name_en" VARCHAR(140) NOT NULL,
  "name_ar" VARCHAR(140) NOT NULL,
  "description_en" TEXT NOT NULL,
  "description_ar" TEXT NOT NULL,
  "allowed_scopes" "permission_scope"[] NOT NULL,
  "alumni_allowed_scopes" "permission_scope"[] NOT NULL DEFAULT ARRAY[]::"permission_scope"[],
  "is_super_admin_only" BOOLEAN NOT NULL DEFAULT false,
  "allow_external_override" BOOLEAN NOT NULL DEFAULT true,
  "is_operational" BOOLEAN NOT NULL DEFAULT true,
  "is_active" BOOLEAN NOT NULL DEFAULT true,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "permissions_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "permissions_key_key" ON "permissions"("key");
CREATE INDEX "permissions_module_is_active_idx" ON "permissions"("module", "is_active");

-- 6. Create system_role_permissions (STUDENT baseline)
CREATE TABLE "system_role_permissions" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "system_role" "system_role" NOT NULL,
  "permission_id" UUID NOT NULL,
  "scope" "permission_scope" NOT NULL DEFAULT 'OWN',
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "system_role_permissions_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "system_role_permissions_permission_id_fkey" FOREIGN KEY ("permission_id") REFERENCES "permissions"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "system_role_permissions_system_role_permission_id_key" ON "system_role_permissions"("system_role", "permission_id");
CREATE INDEX "system_role_permissions_permission_id_idx" ON "system_role_permissions"("permission_id");

-- 7. Create functional_roles (5 predefined system-managed roles)
CREATE TABLE "functional_roles" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "key" "functional_role_key" NOT NULL,
  "name_en" VARCHAR(120) NOT NULL,
  "name_ar" VARCHAR(120) NOT NULL,
  "description_en" TEXT NOT NULL,
  "description_ar" TEXT NOT NULL,
  "requires_committee" BOOLEAN NOT NULL DEFAULT false,
  "is_single_occupant" BOOLEAN NOT NULL DEFAULT false,
  "sort_order" INTEGER NOT NULL DEFAULT 1,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "functional_roles_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "functional_roles_key_key" ON "functional_roles"("key");

-- 8. Create functional_role_permissions (Super Admin configurable)
CREATE TABLE "functional_role_permissions" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "functional_role_id" UUID NOT NULL,
  "permission_id" UUID NOT NULL,
  "scope" "permission_scope" NOT NULL,
  "updated_by_id" UUID,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "functional_role_permissions_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "functional_role_permissions_functional_role_id_fkey" FOREIGN KEY ("functional_role_id") REFERENCES "functional_roles"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "functional_role_permissions_permission_id_fkey" FOREIGN KEY ("permission_id") REFERENCES "permissions"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "functional_role_permissions_functional_role_id_permission_id_key" ON "functional_role_permissions"("functional_role_id", "permission_id");
CREATE INDEX "functional_role_permissions_permission_id_idx" ON "functional_role_permissions"("permission_id");

-- 9. Create functional_role_assignments (full assignment history + partial unique constraints)
CREATE TABLE "functional_role_assignments" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "user_id" UUID,
  "member_id" UUID NOT NULL,
  "functional_role_id" UUID NOT NULL,
  "role_key" "functional_role_key" NOT NULL,
  "committee_id" UUID,
  "started_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "ended_at" TIMESTAMPTZ(3),
  "assigned_by_id" UUID,
  "notes" TEXT,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "functional_role_assignments_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "functional_role_assignments_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT "functional_role_assignments_member_id_fkey" FOREIGN KEY ("member_id") REFERENCES "members"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "functional_role_assignments_functional_role_id_fkey" FOREIGN KEY ("functional_role_id") REFERENCES "functional_roles"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "functional_role_assignments_committee_id_fkey" FOREIGN KEY ("committee_id") REFERENCES "committees"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "functional_role_assignments_assigned_by_id_fkey" FOREIGN KEY ("assigned_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE
);
CREATE INDEX "functional_role_assignments_member_id_ended_at_idx" ON "functional_role_assignments"("member_id", "ended_at");
CREATE INDEX "functional_role_assignments_user_id_ended_at_idx" ON "functional_role_assignments"("user_id", "ended_at");
CREATE INDEX "functional_role_assignments_role_key_ended_at_idx" ON "functional_role_assignments"("role_key", "ended_at");
CREATE INDEX "functional_role_assignments_committee_id_ended_at_idx" ON "functional_role_assignments"("committee_id", "ended_at");

-- Enforce at most ONE active Functional Role per member and per user
CREATE UNIQUE INDEX "uq_functional_role_assignments_one_active_per_member"
  ON "functional_role_assignments" ("member_id")
  WHERE "ended_at" IS NULL;

CREATE UNIQUE INDEX "uq_functional_role_assignments_one_active_per_user"
  ON "functional_role_assignments" ("user_id")
  WHERE "user_id" IS NOT NULL AND "ended_at" IS NULL;

-- Enforce single active occupant for Board/Committee leadership slots
CREATE UNIQUE INDEX "uq_functional_role_assignments_single_leadership_slot"
  ON "functional_role_assignments" ("role_key", COALESCE("committee_id", '00000000-0000-0000-0000-000000000000'::uuid))
  WHERE "ended_at" IS NULL AND "role_key" IN ('BOARD_HEAD', 'BOARD_VICE_HEAD', 'COMMITTEE_HEAD', 'COMMITTEE_VICE_HEAD');

-- Enforce at most ONE active committee membership per member
CREATE UNIQUE INDEX IF NOT EXISTS "uq_committee_memberships_one_active_per_member"
  ON "committee_memberships" ("member_id")
  WHERE "ended_at" IS NULL;

-- 10. Create user_permission_overrides (External Permissions: GRANT / DENY)
CREATE TABLE "user_permission_overrides" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "user_id" UUID NOT NULL,
  "permission_id" UUID NOT NULL,
  "effect" "permission_override_effect" NOT NULL,
  "scope" "permission_scope" NOT NULL,
  "committee_id" UUID,
  "reason" TEXT NOT NULL,
  "created_by_id" UUID NOT NULL,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "revoked_at" TIMESTAMPTZ(3),
  "revoked_by_id" UUID,
  "revoked_reason" TEXT,

  CONSTRAINT "user_permission_overrides_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "user_permission_overrides_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "user_permission_overrides_permission_id_fkey" FOREIGN KEY ("permission_id") REFERENCES "permissions"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "user_permission_overrides_committee_id_fkey" FOREIGN KEY ("committee_id") REFERENCES "committees"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "user_permission_overrides_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "user_permission_overrides_revoked_by_id_fkey" FOREIGN KEY ("revoked_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE
);
CREATE INDEX "user_permission_overrides_user_id_revoked_at_idx" ON "user_permission_overrides"("user_id", "revoked_at");
CREATE INDEX "user_permission_overrides_permission_id_revoked_at_idx" ON "user_permission_overrides"("permission_id", "revoked_at");
CREATE INDEX "user_permission_overrides_committee_id_idx" ON "user_permission_overrides"("committee_id");

-- Scope-aware active override uniqueness:
-- GLOBAL and OWN occupy distinct scope slots (no null committee_id collision),
-- COMMITTEE requires a valid committee_id, and omitting effect prevents simultaneous active GRANT + DENY on the same slot.
CREATE UNIQUE INDEX "uq_user_permission_overrides_one_active"
  ON "user_permission_overrides" ("user_id", "permission_id", "scope", COALESCE("committee_id", '00000000-0000-0000-0000-000000000000'::uuid))
  WHERE "revoked_at" IS NULL;

-- 11. Create rbac_seed_versions (non-destructive idempotent default seeding tracker)
CREATE TABLE "rbac_seed_versions" (
  "version_key" VARCHAR(80) NOT NULL,
  "checksum" VARCHAR(64) NOT NULL,
  "notes" TEXT,
  "applied_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "rbac_seed_versions_pkey" PRIMARY KEY ("version_key")
);

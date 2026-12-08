-- Additive User Management Enhancements Migration (0017)
-- Preserves all existing data, RBAC enums, and relationships.

-- 1. Add USER_AVATAR to storage_module enum
ALTER TYPE "storage_module" ADD VALUE IF NOT EXISTS 'USER_AVATAR';

-- 2. Create constrained preference enums
CREATE TYPE "user_theme_preference" AS ENUM ('LIGHT', 'DARK', 'SYSTEM');
CREATE TYPE "user_date_format" AS ENUM ('DD_MM_YYYY', 'MM_DD_YYYY');
CREATE TYPE "user_time_format" AS ENUM ('H12', 'H24');

-- 3. Add additive profile/lifecycle columns to users
ALTER TABLE "users"
  ADD COLUMN "first_name" VARCHAR(80),
  ADD COLUMN "last_name" VARCHAR(80),
  ADD COLUMN "phone" VARCHAR(32),
  ADD COLUMN "bio" TEXT,
  ADD COLUMN "avatar_file_id" UUID,
  ADD COLUMN "must_change_password" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN "deactivated_at" TIMESTAMPTZ(3);

ALTER TABLE "users"
  ADD CONSTRAINT "users_avatar_file_id_fkey"
  FOREIGN KEY ("avatar_file_id") REFERENCES "stored_files"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;

CREATE INDEX "users_created_at_idx" ON "users"("created_at");
CREATE INDEX "users_last_login_at_idx" ON "users"("last_login_at");

-- 4. Create user_preferences table
CREATE TABLE "user_preferences" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "user_id" UUID NOT NULL,
  "locale" VARCHAR(8) NOT NULL DEFAULT 'en',
  "timezone" VARCHAR(64) NOT NULL DEFAULT 'UTC',
  "date_format" "user_date_format" NOT NULL DEFAULT 'DD_MM_YYYY',
  "time_format" "user_time_format" NOT NULL DEFAULT 'H24',
  "theme" "user_theme_preference" NOT NULL DEFAULT 'LIGHT',
  "notification_prefs" JSONB NOT NULL DEFAULT '{}'::jsonb,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "user_preferences_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "user_preferences_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "user_preferences_user_id_key" ON "user_preferences"("user_id");

-- 5. Create user_data_export_requests table
CREATE TABLE "user_data_export_requests" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "user_id" UUID NOT NULL,
  "format" VARCHAR(16) NOT NULL DEFAULT 'JSON',
  "status" VARCHAR(24) NOT NULL DEFAULT 'COMPLETED',
  "ip_address" VARCHAR(64),
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "user_data_export_requests_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "user_data_export_requests_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "user_data_export_requests_user_id_created_at_idx" ON "user_data_export_requests"("user_id", "created_at");

-- ROBO Ecosystem — Phase 4 Authentication, RBAC & Audit Foundation Migration
-- Additive migration only. Does NOT drop, alter, or overwrite any existing tables or data.

CREATE TYPE "public"."account_status" AS ENUM (
  'CREATED',
  'PENDING_ACTIVATION',
  'ACTIVE',
  'SUSPENDED',
  'DISABLED'
);

CREATE TYPE "public"."password_reset_request_status" AS ENUM (
  'PENDING',
  'APPROVED',
  'COMPLETED',
  'REJECTED',
  'EXPIRED'
);

CREATE TYPE "public"."audit_result" AS ENUM (
  'SUCCESS',
  'FAILURE',
  'DENIED'
);

CREATE TABLE "public"."users" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "username" VARCHAR(64) NOT NULL,
  "display_name" VARCHAR(120) NOT NULL,
  "password_hash" TEXT,
  "status" "public"."account_status" NOT NULL DEFAULT 'CREATED',
  "failed_login_attempts" INTEGER NOT NULL DEFAULT 0,
  "locked_until" TIMESTAMPTZ(3),
  "last_login_at" TIMESTAMPTZ(3),
  "password_changed_at" TIMESTAMPTZ(3),
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "users_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "users_username_key" UNIQUE ("username")
);

CREATE INDEX "users_status_idx" ON "public"."users" ("status");

CREATE TRIGGER "set_users_updated_at"
  BEFORE UPDATE ON "public"."users"
  FOR EACH ROW
  EXECUTE FUNCTION "public"."set_updated_at"();

CREATE TABLE "public"."sessions" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "user_id" UUID NOT NULL,
  "token_hash" VARCHAR(64) NOT NULL,
  "remember_me" BOOLEAN NOT NULL DEFAULT false,
  "expires_at" TIMESTAMPTZ(3) NOT NULL,
  "revoked_at" TIMESTAMPTZ(3),
  "ip_address" VARCHAR(64),
  "user_agent" VARCHAR(512),
  "last_seen_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "sessions_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "sessions_token_hash_key" UNIQUE ("token_hash"),
  CONSTRAINT "sessions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX "sessions_user_id_revoked_at_expires_at_idx" ON "public"."sessions" ("user_id", "revoked_at", "expires_at");
CREATE INDEX "sessions_expires_at_idx" ON "public"."sessions" ("expires_at");

CREATE TABLE "public"."roles" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "key" VARCHAR(64) NOT NULL,
  "name_en" VARCHAR(120) NOT NULL,
  "name_ar" VARCHAR(120) NOT NULL,
  "description_en" TEXT NOT NULL,
  "description_ar" TEXT NOT NULL,
  "is_system" BOOLEAN NOT NULL DEFAULT false,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "roles_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "roles_key_key" UNIQUE ("key")
);

CREATE TRIGGER "set_roles_updated_at"
  BEFORE UPDATE ON "public"."roles"
  FOR EACH ROW
  EXECUTE FUNCTION "public"."set_updated_at"();

CREATE TABLE "public"."permissions" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "key" VARCHAR(128) NOT NULL,
  "module" VARCHAR(48) NOT NULL,
  "resource" VARCHAR(48) NOT NULL,
  "action" VARCHAR(32) NOT NULL,
  "scope" VARCHAR(32) NOT NULL,
  "description_en" TEXT NOT NULL,
  "description_ar" TEXT NOT NULL,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "permissions_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "permissions_key_key" UNIQUE ("key")
);

CREATE INDEX "permissions_module_resource_idx" ON "public"."permissions" ("module", "resource");

CREATE TABLE "public"."role_permissions" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "role_id" UUID NOT NULL,
  "permission_id" UUID NOT NULL,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "role_permissions_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "role_permissions_role_id_permission_id_key" UNIQUE ("role_id", "permission_id"),
  CONSTRAINT "role_permissions_role_id_fkey" FOREIGN KEY ("role_id") REFERENCES "public"."roles"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "role_permissions_permission_id_fkey" FOREIGN KEY ("permission_id") REFERENCES "public"."permissions"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX "role_permissions_permission_id_idx" ON "public"."role_permissions" ("permission_id");

CREATE TABLE "public"."user_roles" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "user_id" UUID NOT NULL,
  "role_id" UUID NOT NULL,
  "assigned_by_id" UUID,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "user_roles_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "user_roles_user_id_role_id_key" UNIQUE ("user_id", "role_id"),
  CONSTRAINT "user_roles_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "user_roles_role_id_fkey" FOREIGN KEY ("role_id") REFERENCES "public"."roles"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "user_roles_assigned_by_id_fkey" FOREIGN KEY ("assigned_by_id") REFERENCES "public"."users"("id") ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE INDEX "user_roles_role_id_idx" ON "public"."user_roles" ("role_id");

CREATE TABLE "public"."account_activation_tokens" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "user_id" UUID NOT NULL,
  "token_hash" VARCHAR(64) NOT NULL,
  "expires_at" TIMESTAMPTZ(3) NOT NULL,
  "used_at" TIMESTAMPTZ(3),
  "revoked_at" TIMESTAMPTZ(3),
  "created_by_id" UUID,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "account_activation_tokens_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "account_activation_tokens_token_hash_key" UNIQUE ("token_hash"),
  CONSTRAINT "account_activation_tokens_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "account_activation_tokens_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "public"."users"("id") ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE INDEX "account_activation_tokens_user_id_used_at_revoked_at_idx" ON "public"."account_activation_tokens" ("user_id", "used_at", "revoked_at");

CREATE TABLE "public"."password_reset_requests" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "user_id" UUID NOT NULL,
  "status" "public"."password_reset_request_status" NOT NULL DEFAULT 'PENDING',
  "requested_ip" VARCHAR(64),
  "reviewed_by_id" UUID,
  "reviewed_at" TIMESTAMPTZ(3),
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "password_reset_requests_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "password_reset_requests_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "password_reset_requests_reviewed_by_id_fkey" FOREIGN KEY ("reviewed_by_id") REFERENCES "public"."users"("id") ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE INDEX "password_reset_requests_user_id_status_idx" ON "public"."password_reset_requests" ("user_id", "status");
CREATE INDEX "password_reset_requests_status_created_at_idx" ON "public"."password_reset_requests" ("status", "created_at");

CREATE TRIGGER "set_password_reset_requests_updated_at"
  BEFORE UPDATE ON "public"."password_reset_requests"
  FOR EACH ROW
  EXECUTE FUNCTION "public"."set_updated_at"();

CREATE TABLE "public"."password_reset_tokens" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "user_id" UUID NOT NULL,
  "request_id" UUID NOT NULL,
  "token_hash" VARCHAR(64) NOT NULL,
  "expires_at" TIMESTAMPTZ(3) NOT NULL,
  "used_at" TIMESTAMPTZ(3),
  "revoked_at" TIMESTAMPTZ(3),
  "created_by_id" UUID,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "password_reset_tokens_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "password_reset_tokens_token_hash_key" UNIQUE ("token_hash"),
  CONSTRAINT "password_reset_tokens_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "password_reset_tokens_request_id_fkey" FOREIGN KEY ("request_id") REFERENCES "public"."password_reset_requests"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "password_reset_tokens_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "public"."users"("id") ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE INDEX "password_reset_tokens_request_id_used_at_revoked_at_idx" ON "public"."password_reset_tokens" ("request_id", "used_at", "revoked_at");
CREATE INDEX "password_reset_tokens_user_id_used_at_revoked_at_idx" ON "public"."password_reset_tokens" ("user_id", "used_at", "revoked_at");

-- Enforces at the database layer that only one active (unused, unrevoked) reset token
-- may exist per password recovery request at any time (Phase 4 Q1 requirement).
CREATE UNIQUE INDEX "uq_password_reset_tokens_one_active_per_request"
  ON "public"."password_reset_tokens" ("request_id")
  WHERE "used_at" IS NULL AND "revoked_at" IS NULL;

CREATE TABLE "public"."auth_rate_limits" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "bucket_key" VARCHAR(160) NOT NULL,
  "count" INTEGER NOT NULL DEFAULT 0,
  "window_start" TIMESTAMPTZ(3) NOT NULL,
  "blocked_until" TIMESTAMPTZ(3),
  "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "auth_rate_limits_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "auth_rate_limits_bucket_key_key" UNIQUE ("bucket_key")
);

CREATE INDEX "auth_rate_limits_blocked_until_idx" ON "public"."auth_rate_limits" ("blocked_until");

CREATE TRIGGER "set_auth_rate_limits_updated_at"
  BEFORE UPDATE ON "public"."auth_rate_limits"
  FOR EACH ROW
  EXECUTE FUNCTION "public"."set_updated_at"();

CREATE TABLE "public"."audit_logs" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "actor_user_id" UUID,
  "action" VARCHAR(80) NOT NULL,
  "target_type" VARCHAR(64),
  "target_id" VARCHAR(128),
  "result" "public"."audit_result" NOT NULL,
  "ip_address" VARCHAR(64),
  "user_agent" VARCHAR(512),
  "metadata" JSONB,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "audit_logs_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "audit_logs_actor_user_id_fkey" FOREIGN KEY ("actor_user_id") REFERENCES "public"."users"("id") ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE INDEX "audit_logs_actor_user_id_created_at_idx" ON "public"."audit_logs" ("actor_user_id", "created_at");
CREATE INDEX "audit_logs_action_created_at_idx" ON "public"."audit_logs" ("action", "created_at");
CREATE INDEX "audit_logs_created_at_idx" ON "public"."audit_logs" ("created_at");

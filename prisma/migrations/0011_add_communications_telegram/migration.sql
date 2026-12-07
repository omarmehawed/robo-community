-- Phase 12: Communication System & Official Telegram Bot API Integration

CREATE TYPE "telegram_connection_status" AS ENUM (
  'CONNECTED',
  'DISCONNECTED',
  'MISCONFIGURED',
  'WEBHOOK_ERROR',
  'UNAVAILABLE'
);

CREATE TYPE "telegram_chat_type" AS ENUM ('PRIVATE', 'GROUP', 'SUPERGROUP', 'CHANNEL');

CREATE TYPE "notification_category" AS ENUM (
  'ACCOUNT_SECURITY',
  'RECRUITMENT',
  'TASK_ASSIGNED',
  'TASK_REVIEWED',
  'POINTS_UPDATED',
  'RANK_UPDATED',
  'EVENT_ANNOUNCEMENT',
  'EVENT_REMINDER',
  'COMPETITION_UPDATE',
  'COMPETITION_RESULT',
  'GENERAL_ANNOUNCEMENT'
);

CREATE TYPE "announcement_audience" AS ENUM (
  'PUBLIC',
  'ALL_MEMBERS',
  'COMMITTEE',
  'INTERNAL_ADMINS'
);

CREATE TYPE "announcement_status" AS ENUM (
  'DRAFT',
  'SCHEDULED',
  'PUBLISHED',
  'ARCHIVED',
  'CANCELLED'
);

CREATE TYPE "delivery_status" AS ENUM ('QUEUED', 'PROCESSING', 'SENT', 'FAILED', 'CANCELLED');

CREATE TYPE "delivery_error_category" AS ENUM (
  'NONE',
  'RATE_LIMITED',
  'NETWORK_TRANSIENT',
  'UNAUTHORIZED',
  'BOT_BLOCKED',
  'INVALID_DESTINATION',
  'BAD_REQUEST',
  'UNKNOWN'
);

CREATE TABLE "telegram_bot_configs" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "singleton_key" VARCHAR(24) NOT NULL DEFAULT 'DEFAULT',
  "encrypted_bot_token" TEXT,
  "bot_token_key_version" VARCHAR(16),
  "masked_token_hint" VARCHAR(32),
  "bot_telegram_id" BIGINT,
  "bot_username" VARCHAR(64),
  "bot_display_name" VARCHAR(120),
  "api_base_url" VARCHAR(180) NOT NULL DEFAULT 'https://api.telegram.org',
  "integration_enabled" BOOLEAN NOT NULL DEFAULT false,
  "webhook_url" TEXT,
  "encrypted_webhook_secret" TEXT,
  "webhook_secret_key_version" VARCHAR(16),
  "masked_webhook_hint" VARCHAR(32),
  "connection_status" "telegram_connection_status" NOT NULL DEFAULT 'DISCONNECTED',
  "last_health_check_at" TIMESTAMPTZ(3),
  "last_health_error" TEXT,
  "last_webhook_update_at" TIMESTAMPTZ(3),
  "updated_by_id" UUID,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "telegram_bot_configs_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "telegram_bot_configs_singleton_key_key" ON "telegram_bot_configs"("singleton_key");

CREATE TABLE "telegram_processed_updates" (
  "update_id" BIGINT NOT NULL,
  "update_type" VARCHAR(48) NOT NULL,
  "received_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "telegram_processed_updates_pkey" PRIMARY KEY ("update_id")
);

CREATE TABLE "telegram_destinations" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "telegram_chat_id" BIGINT NOT NULL,
  "title" VARCHAR(180) NOT NULL,
  "chat_type" "telegram_chat_type" NOT NULL,
  "username" VARCHAR(64),
  "is_enabled" BOOLEAN NOT NULL DEFAULT true,
  "is_verified" BOOLEAN NOT NULL DEFAULT false,
  "allowed_categories" JSONB NOT NULL DEFAULT '[]',
  "last_interaction_at" TIMESTAMPTZ(3),
  "registered_by_id" UUID,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "telegram_destinations_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "telegram_destinations_telegram_chat_id_key" ON "telegram_destinations"("telegram_chat_id");
CREATE INDEX "telegram_destinations_is_enabled_is_verified_idx" ON "telegram_destinations"("is_enabled", "is_verified");

CREATE TABLE "telegram_member_links" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "user_id" UUID NOT NULL,
  "telegram_user_id" BIGINT NOT NULL,
  "telegram_chat_id" BIGINT NOT NULL,
  "telegram_username_snapshot" VARCHAR(64),
  "linked_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "unlinked_at" TIMESTAMPTZ(3),

  CONSTRAINT "telegram_member_links_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "telegram_member_links_user_id_key" ON "telegram_member_links"("user_id");
CREATE UNIQUE INDEX "telegram_member_links_telegram_user_id_key" ON "telegram_member_links"("telegram_user_id");
CREATE INDEX "telegram_member_links_user_id_unlinked_at_idx" ON "telegram_member_links"("user_id", "unlinked_at");

CREATE TABLE "telegram_link_codes" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "user_id" UUID NOT NULL,
  "code_hash" VARCHAR(64) NOT NULL,
  "expires_at" TIMESTAMPTZ(3) NOT NULL,
  "used_at" TIMESTAMPTZ(3),
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "telegram_link_codes_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "telegram_link_codes_code_hash_key" ON "telegram_link_codes"("code_hash");
CREATE INDEX "telegram_link_codes_user_id_created_at_idx" ON "telegram_link_codes"("user_id", "created_at");

CREATE TABLE "member_notification_preferences" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "user_id" UUID NOT NULL,
  "category" "notification_category" NOT NULL,
  "enabled" BOOLEAN NOT NULL DEFAULT true,
  "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "member_notification_preferences_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "member_notification_preferences_user_id_category_key" ON "member_notification_preferences"("user_id", "category");

CREATE TABLE "notification_routing_rules" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "category" "notification_category" NOT NULL,
  "is_enabled" BOOLEAN NOT NULL DEFAULT true,
  "send_to_linked_member" BOOLEAN NOT NULL DEFAULT true,
  "destination_id" UUID,
  "template_id" UUID,
  "retry_enabled" BOOLEAN NOT NULL DEFAULT true,
  "updated_by_id" UUID,
  "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "notification_routing_rules_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "notification_routing_rules_category_key" ON "notification_routing_rules"("category");

CREATE TABLE "message_templates" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "slug" VARCHAR(80) NOT NULL,
  "name" VARCHAR(140) NOT NULL,
  "category" "notification_category" NOT NULL,
  "body_en" TEXT NOT NULL,
  "body_ar" TEXT NOT NULL,
  "allowed_variables" JSONB NOT NULL DEFAULT '[]',
  "is_active" BOOLEAN NOT NULL DEFAULT true,
  "version" INTEGER NOT NULL DEFAULT 1,
  "updated_by_id" UUID,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "message_templates_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "message_templates_slug_key" ON "message_templates"("slug");
CREATE INDEX "message_templates_category_is_active_idx" ON "message_templates"("category", "is_active");

CREATE TABLE "announcements" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "slug" VARCHAR(120) NOT NULL,
  "title_en" VARCHAR(180) NOT NULL,
  "title_ar" VARCHAR(180) NOT NULL,
  "body_en" TEXT NOT NULL,
  "body_ar" TEXT NOT NULL,
  "audience" "announcement_audience" NOT NULL DEFAULT 'ALL_MEMBERS',
  "committee_id" UUID,
  "status" "announcement_status" NOT NULL DEFAULT 'DRAFT',
  "is_public" BOOLEAN NOT NULL DEFAULT false,
  "scheduled_for" TIMESTAMPTZ(3),
  "published_at" TIMESTAMPTZ(3),
  "published_by_id" UUID,
  "telegram_destination_id" UUID,
  "telegram_dispatched_at" TIMESTAMPTZ(3),
  "created_by_id" UUID,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "announcements_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "announcements_slug_key" ON "announcements"("slug");
CREATE INDEX "announcements_status_is_public_published_at_idx" ON "announcements"("status", "is_public", "published_at");

CREATE TABLE "telegram_deliveries" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "idempotency_key" VARCHAR(180) NOT NULL,
  "category" "notification_category" NOT NULL,
  "recipient_user_id" UUID,
  "destination_chat_id" BIGINT NOT NULL,
  "template_id" UUID,
  "announcement_id" UUID,
  "content_snapshot" TEXT NOT NULL,
  "status" "delivery_status" NOT NULL DEFAULT 'QUEUED',
  "attempt_count" INTEGER NOT NULL DEFAULT 0,
  "max_attempts" INTEGER NOT NULL DEFAULT 5,
  "last_attempt_at" TIMESTAMPTZ(3),
  "next_retry_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "processing_lease_at" TIMESTAMPTZ(3),
  "telegram_message_id" BIGINT,
  "error_category" "delivery_error_category" NOT NULL DEFAULT 'NONE',
  "safe_error_message" TEXT,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "completed_at" TIMESTAMPTZ(3),

  CONSTRAINT "telegram_deliveries_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "telegram_deliveries_idempotency_key_key" ON "telegram_deliveries"("idempotency_key");
CREATE INDEX "telegram_deliveries_status_next_retry_at_idx" ON "telegram_deliveries"("status", "next_retry_at");
CREATE INDEX "telegram_deliveries_category_status_idx" ON "telegram_deliveries"("category", "status");

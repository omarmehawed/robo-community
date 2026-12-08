-- Additive Migration 0019: Telegram Management Center, Single-Language Message Templates, Security Events, OIDC Login State & Recruitment Milestones

CREATE TYPE "TelegramTemplateLanguage" AS ENUM ('AR', 'EN');

CREATE TYPE "TelegramTemplateCategory" AS ENUM (
  'AUTHENTICATION',
  'SECURITY',
  'PASSWORD_RECOVERY',
  'TASKS',
  'EVENTS',
  'COMPETITIONS',
  'RECRUITMENT',
  'MEMBERSHIP',
  'LEADERSHIP',
  'PERMISSIONS_AND_ACCESS',
  'SYSTEM'
);

ALTER TABLE "telegram_deliveries"
  ADD COLUMN IF NOT EXISTS "template_key" VARCHAR(80),
  ADD COLUMN IF NOT EXISTS "event_key" VARCHAR(80),
  ADD COLUMN IF NOT EXISTS "title_snapshot" VARCHAR(200);

CREATE INDEX IF NOT EXISTS "telegram_deliveries_template_key_idx"
  ON "telegram_deliveries"("template_key");
CREATE INDEX IF NOT EXISTS "telegram_deliveries_event_key_idx"
  ON "telegram_deliveries"("event_key");

CREATE TABLE "telegram_message_templates" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "template_key" VARCHAR(80) NOT NULL,
  "event_key" VARCHAR(80) NOT NULL,
  "category" "TelegramTemplateCategory" NOT NULL,
  "language" "TelegramTemplateLanguage" NOT NULL DEFAULT 'AR',
  "title" VARCHAR(200) NOT NULL,
  "body" TEXT NOT NULL,
  "default_title" VARCHAR(200) NOT NULL,
  "default_body" TEXT NOT NULL,
  "supported_variables" JSONB NOT NULL DEFAULT '[]',
  "trigger_module" VARCHAR(48) NOT NULL DEFAULT 'system',
  "is_enabled" BOOLEAN NOT NULL DEFAULT true,
  "is_trigger_active" BOOLEAN NOT NULL DEFAULT true,
  "is_system_template" BOOLEAN NOT NULL DEFAULT true,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "telegram_message_templates_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "telegram_message_templates_template_key_key" ON "telegram_message_templates"("template_key");
CREATE UNIQUE INDEX "telegram_message_templates_event_key_key" ON "telegram_message_templates"("event_key");
CREATE INDEX "telegram_message_templates_category_is_enabled_idx" ON "telegram_message_templates"("category", "is_enabled");

CREATE TABLE "telegram_security_events" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "event_key" VARCHAR(80) NOT NULL,
  "category" "TelegramTemplateCategory" NOT NULL,
  "affected_user_id" UUID,
  "actor_user_id" UUID,
  "ip_address" VARCHAR(64),
  "user_agent" VARCHAR(512),
  "device_summary" VARCHAR(120),
  "previous_state" JSONB,
  "new_state" JSONB,
  "metadata" JSONB,
  "audit_log_id" UUID,
  "telegram_delivery_id" UUID,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "telegram_security_events_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "telegram_security_events_created_at_idx" ON "telegram_security_events"("created_at");
CREATE INDEX "telegram_security_events_affected_user_id_created_at_idx" ON "telegram_security_events"("affected_user_id", "created_at");
CREATE INDEX "telegram_security_events_event_key_created_at_idx" ON "telegram_security_events"("event_key", "created_at");
CREATE INDEX "telegram_security_events_category_created_at_idx" ON "telegram_security_events"("category", "created_at");

CREATE TABLE "telegram_oidc_states" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "state" VARCHAR(128) NOT NULL,
  "nonce" VARCHAR(128) NOT NULL,
  "code_verifier" VARCHAR(128) NOT NULL,
  "locale" VARCHAR(8) NOT NULL DEFAULT 'en',
  "next_path" VARCHAR(256) NOT NULL DEFAULT '/en/workspace',
  "expires_at" TIMESTAMPTZ(3) NOT NULL,
  "used_at" TIMESTAMPTZ(3),
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "telegram_oidc_states_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "telegram_oidc_states_state_key" ON "telegram_oidc_states"("state");
CREATE INDEX "telegram_oidc_states_expires_at_idx" ON "telegram_oidc_states"("expires_at");

CREATE TABLE "recruitment_milestone_logs" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "cycle_id" UUID NOT NULL,
  "milestone_number" INTEGER NOT NULL,
  "total_applications" INTEGER NOT NULL,
  "triggered_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "recruitment_milestone_logs_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "recruitment_milestone_logs_cycle_id_milestone_number_key"
  ON "recruitment_milestone_logs"("cycle_id", "milestone_number");

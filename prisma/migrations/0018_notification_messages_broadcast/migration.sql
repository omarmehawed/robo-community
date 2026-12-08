-- Additive Migration 0018: Notification Messages & Targeted Broadcast System + Persistent In-App Notifications

CREATE TYPE "NotificationAudienceType" AS ENUM (
  'ALL_ACTIVE_USERS',
  'ENTIRE_COMMITTEE',
  'SELECTED_USERS',
  'SELECTED_COMMITTEE_MEMBERS'
);

CREATE TYPE "NotificationBroadcastStatus" AS ENUM (
  'DRAFT',
  'QUEUED',
  'SENDING',
  'COMPLETED',
  'PARTIALLY_FAILED',
  'FAILED'
);

CREATE TYPE "InAppDeliveryStatus" AS ENUM ('CREATED', 'FAILED');

CREATE TYPE "BroadcastTelegramStatus" AS ENUM (
  'PENDING',
  'QUEUED',
  'SENT',
  'FAILED',
  'SKIPPED_NOT_LINKED',
  'SKIPPED_DISABLED',
  'BLOCKED_BY_TELEGRAM'
);

ALTER TABLE "telegram_deliveries"
  ADD COLUMN IF NOT EXISTS "broadcast_recipient_id" UUID,
  ADD COLUMN IF NOT EXISTS "action_label" VARCHAR(64),
  ADD COLUMN IF NOT EXISTS "action_url" TEXT;

CREATE INDEX IF NOT EXISTS "telegram_deliveries_broadcast_recipient_id_idx"
  ON "telegram_deliveries"("broadcast_recipient_id");

CREATE TABLE "notification_broadcasts" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "idempotency_key" VARCHAR(120) NOT NULL,
  "title_en" VARCHAR(160) NOT NULL,
  "title_ar" VARCHAR(160) NOT NULL,
  "body_en" TEXT NOT NULL,
  "body_ar" TEXT NOT NULL,
  "action_label_en" VARCHAR(64),
  "action_label_ar" VARCHAR(64),
  "action_url" TEXT,
  "audience_type" "NotificationAudienceType" NOT NULL,
  "audience_criteria" JSONB NOT NULL DEFAULT '{}',
  "in_app_enabled" BOOLEAN NOT NULL DEFAULT true,
  "telegram_enabled" BOOLEAN NOT NULL DEFAULT true,
  "status" "NotificationBroadcastStatus" NOT NULL DEFAULT 'QUEUED',
  "total_recipients" INTEGER NOT NULL DEFAULT 0,
  "in_app_created_count" INTEGER NOT NULL DEFAULT 0,
  "telegram_queued_count" INTEGER NOT NULL DEFAULT 0,
  "telegram_sent_count" INTEGER NOT NULL DEFAULT 0,
  "telegram_failed_count" INTEGER NOT NULL DEFAULT 0,
  "telegram_skipped_count" INTEGER NOT NULL DEFAULT 0,
  "created_by_id" UUID NOT NULL,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "queued_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "started_at" TIMESTAMPTZ(3),
  "completed_at" TIMESTAMPTZ(3),
  CONSTRAINT "notification_broadcasts_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "notification_broadcasts_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE UNIQUE INDEX "notification_broadcasts_idempotency_key_key" ON "notification_broadcasts"("idempotency_key");
CREATE INDEX "notification_broadcasts_status_created_at_idx" ON "notification_broadcasts"("status", "created_at");
CREATE INDEX "notification_broadcasts_created_by_id_created_at_idx" ON "notification_broadcasts"("created_by_id", "created_at");

CREATE TABLE "notification_broadcast_recipients" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "broadcast_id" UUID NOT NULL,
  "user_id" UUID NOT NULL,
  "committee_id" UUID,
  "committee_name_snapshot" VARCHAR(120),
  "preferred_locale" VARCHAR(8) NOT NULL DEFAULT 'en',
  "in_app_status" "InAppDeliveryStatus" NOT NULL DEFAULT 'CREATED',
  "in_app_read_at" TIMESTAMPTZ(3),
  "telegram_status" "BroadcastTelegramStatus" NOT NULL DEFAULT 'PENDING',
  "telegram_attempt_count" INTEGER NOT NULL DEFAULT 0,
  "telegram_sent_at" TIMESTAMPTZ(3),
  "last_telegram_attempt_at" TIMESTAMPTZ(3),
  "safe_failure_code" VARCHAR(64),
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "notification_broadcast_recipients_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "notification_broadcast_recipients_broadcast_id_fkey" FOREIGN KEY ("broadcast_id") REFERENCES "notification_broadcasts"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "notification_broadcast_recipients_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX "notification_broadcast_recipients_broadcast_id_user_id_key"
  ON "notification_broadcast_recipients"("broadcast_id", "user_id");
CREATE INDEX "notification_broadcast_recipients_broadcast_id_telegram_status_idx"
  ON "notification_broadcast_recipients"("broadcast_id", "telegram_status");
CREATE INDEX "notification_broadcast_recipients_user_id_created_at_idx"
  ON "notification_broadcast_recipients"("user_id", "created_at");

CREATE TABLE "in_app_notifications" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "user_id" UUID NOT NULL,
  "broadcast_id" UUID,
  "broadcast_recipient_id" UUID,
  "category" VARCHAR(48) NOT NULL DEFAULT 'committeeAnnouncements',
  "title_en" VARCHAR(160) NOT NULL,
  "title_ar" VARCHAR(160) NOT NULL,
  "body_en" TEXT NOT NULL,
  "body_ar" TEXT NOT NULL,
  "action_label_en" VARCHAR(64),
  "action_label_ar" VARCHAR(64),
  "action_url" TEXT,
  "read_at" TIMESTAMPTZ(3),
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "in_app_notifications_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "in_app_notifications_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "in_app_notifications_broadcast_id_fkey" FOREIGN KEY ("broadcast_id") REFERENCES "notification_broadcasts"("id") ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT "in_app_notifications_broadcast_recipient_id_fkey" FOREIGN KEY ("broadcast_recipient_id") REFERENCES "notification_broadcast_recipients"("id") ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE UNIQUE INDEX "in_app_notifications_broadcast_recipient_id_key"
  ON "in_app_notifications"("broadcast_recipient_id");
CREATE INDEX "in_app_notifications_user_id_read_at_created_at_idx"
  ON "in_app_notifications"("user_id", "read_at", "created_at");
CREATE INDEX "in_app_notifications_broadcast_id_idx"
  ON "in_app_notifications"("broadcast_id");

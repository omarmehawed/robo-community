-- ROBO Ecosystem — Phase 8 Points, Ranks & Achievements Migration
CREATE TYPE "public"."point_transaction_type" AS ENUM ('AWARD', 'CORRECTION');
CREATE TYPE "public"."point_source" AS ENUM ('TASK', 'TRAINING', 'COMPETITION', 'COMPETITION_WIN', 'ACTIVITY', 'CORRECTION');
CREATE TYPE "public"."approval_status" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');
CREATE TYPE "public"."rank_key" AS ENUM ('ROOKIE', 'ENGINEER', 'INNOVATOR');
CREATE TYPE "public"."achievement_category" AS ENUM ('TECHNICAL', 'COMPETITION', 'TRAINING', 'COMMUNITY', 'ORGANIZATIONAL');

CREATE TABLE "public"."point_transactions" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "member_id" UUID NOT NULL,
  "amount" INTEGER NOT NULL,
  "type" "public"."point_transaction_type" NOT NULL DEFAULT 'AWARD',
  "source" "public"."point_source" NOT NULL,
  "source_ref_key" VARCHAR(160),
  "reason" TEXT NOT NULL,
  "status" "public"."approval_status" NOT NULL DEFAULT 'PENDING',
  "created_by_id" UUID,
  "reviewed_by_id" UUID,
  "reviewed_at" TIMESTAMPTZ(3),
  "review_note" TEXT,
  "related_transaction_id" UUID,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "point_transactions_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "point_transactions_member_id_source_source_ref_key_key" UNIQUE ("member_id", "source", "source_ref_key")
);
CREATE INDEX "point_transactions_member_id_status_idx" ON "public"."point_transactions" ("member_id", "status");
CREATE INDEX "point_transactions_status_created_at_idx" ON "public"."point_transactions" ("status", "created_at");

CREATE TABLE "public"."rank_definitions" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "key" "public"."rank_key" NOT NULL,
  "sort_order" INTEGER NOT NULL,
  "name_en" VARCHAR(80) NOT NULL,
  "name_ar" VARCHAR(80) NOT NULL,
  "description_en" TEXT NOT NULL,
  "description_ar" TEXT NOT NULL,
  "min_approved_points" INTEGER,
  "required_achievement_count" INTEGER,
  "auto_promotion_enabled" BOOLEAN NOT NULL DEFAULT false,
  "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "rank_definitions_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "rank_definitions_key_key" UNIQUE ("key")
);
CREATE TRIGGER "set_rank_definitions_updated_at" BEFORE UPDATE ON "public"."rank_definitions" FOR EACH ROW EXECUTE FUNCTION "public"."set_updated_at"();

CREATE TABLE "public"."member_rank_history" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "member_id" UUID NOT NULL,
  "rank_key" "public"."rank_key" NOT NULL,
  "awarded_by_id" UUID,
  "reason" TEXT,
  "started_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "ended_at" TIMESTAMPTZ(3),
  CONSTRAINT "member_rank_history_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "member_rank_history_member_id_ended_at_idx" ON "public"."member_rank_history" ("member_id", "ended_at");

CREATE TABLE "public"."achievements" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "title_en" VARCHAR(160) NOT NULL,
  "title_ar" VARCHAR(160) NOT NULL,
  "description_en" TEXT NOT NULL,
  "description_ar" TEXT NOT NULL,
  "category" "public"."achievement_category" NOT NULL,
  "member_id" UUID,
  "committee_id" UUID,
  "achieved_at" TIMESTAMPTZ(3) NOT NULL,
  "evidence_url" TEXT,
  "approval_status" "public"."approval_status" NOT NULL DEFAULT 'PENDING',
  "is_public" BOOLEAN NOT NULL DEFAULT false,
  "approved_by_id" UUID,
  "approved_at" TIMESTAMPTZ(3),
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "achievements_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "achievements_approval_status_is_public_idx" ON "public"."achievements" ("approval_status", "is_public");
CREATE INDEX "achievements_member_id_idx" ON "public"."achievements" ("member_id");
CREATE TRIGGER "set_achievements_updated_at" BEFORE UPDATE ON "public"."achievements" FOR EACH ROW EXECUTE FUNCTION "public"."set_updated_at"();

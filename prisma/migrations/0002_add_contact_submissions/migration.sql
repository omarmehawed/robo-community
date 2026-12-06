-- ROBO Ecosystem — Phase 3 Contact Submissions Migration
-- Additive migration only: creates `contact_submission_status` enum,
-- `contact_submissions` table, index, and `updated_at` trigger.
-- Does NOT drop, alter, or overwrite any existing tables or data.

CREATE TYPE "public"."contact_submission_status" AS ENUM (
  'PENDING',
  'REVIEWED',
  'RESOLVED',
  'ARCHIVED'
);

CREATE TABLE "public"."contact_submissions" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "name" VARCHAR(120) NOT NULL,
  "email" VARCHAR(254) NOT NULL,
  "subject" VARCHAR(200) NOT NULL,
  "message" TEXT NOT NULL,
  "status" "public"."contact_submission_status" NOT NULL DEFAULT 'PENDING',
  "consent_accepted_at" TIMESTAMPTZ(3) NOT NULL,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "contact_submissions_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "contact_submissions_status_created_at_idx"
  ON "public"."contact_submissions" ("status", "created_at");

CREATE TRIGGER "set_contact_submissions_updated_at"
  BEFORE UPDATE ON "public"."contact_submissions"
  FOR EACH ROW
  EXECUTE FUNCTION "public"."set_updated_at"();

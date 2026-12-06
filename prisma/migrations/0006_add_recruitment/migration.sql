-- ROBO Ecosystem — Phase 7 Recruitment Management Migration
CREATE TYPE "public"."recruitment_cycle_status" AS ENUM ('DRAFT', 'SCHEDULED', 'OPEN', 'CLOSED', 'COMPLETED', 'CANCELLED');
CREATE TYPE "public"."application_status" AS ENUM ('SUBMITTED', 'UNDER_REVIEW', 'SHORTLISTED', 'INTERVIEW_SCHEDULED', 'INTERVIEW_COMPLETED', 'ACCEPTED', 'REJECTED', 'WITHDRAWN');
CREATE TYPE "public"."interview_status" AS ENUM ('SCHEDULED', 'COMPLETED', 'NO_SHOW', 'CANCELLED');

CREATE TABLE "public"."recruitment_cycles" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "slug" VARCHAR(80) NOT NULL,
  "title_en" VARCHAR(160) NOT NULL,
  "title_ar" VARCHAR(160) NOT NULL,
  "description_en" TEXT NOT NULL,
  "description_ar" TEXT NOT NULL,
  "opens_at" TIMESTAMPTZ(3) NOT NULL,
  "closes_at" TIMESTAMPTZ(3) NOT NULL,
  "status" "public"."recruitment_cycle_status" NOT NULL DEFAULT 'DRAFT',
  "available_committee_slugs" JSONB NOT NULL,
  "evaluation_criteria_config" JSONB,
  "public_info_en" TEXT,
  "public_info_ar" TEXT,
  "internal_notes" TEXT,
  "created_by_id" UUID,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "recruitment_cycles_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "recruitment_cycles_slug_key" UNIQUE ("slug")
);
CREATE INDEX "recruitment_cycles_status_opens_at_closes_at_idx" ON "public"."recruitment_cycles" ("status", "opens_at", "closes_at");
CREATE TRIGGER "set_recruitment_cycles_updated_at" BEFORE UPDATE ON "public"."recruitment_cycles" FOR EACH ROW EXECUTE FUNCTION "public"."set_updated_at"();

CREATE TABLE "public"."recruitment_applications" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "cycle_id" UUID NOT NULL,
  "applicant_full_name" VARCHAR(120) NOT NULL,
  "applicant_email" VARCHAR(254) NOT NULL,
  "applicant_phone" VARCHAR(32) NOT NULL,
  "university_name" VARCHAR(140),
  "academic_year" VARCHAR(64),
  "preferred_committee_id" UUID NOT NULL,
  "experience" TEXT,
  "skills" TEXT,
  "motivation" TEXT NOT NULL,
  "consent_accepted_at" TIMESTAMPTZ(3) NOT NULL,
  "status" "public"."application_status" NOT NULL DEFAULT 'SUBMITTED',
  "assigned_reviewer_id" UUID,
  "decision_by_id" UUID,
  "decision_at" TIMESTAMPTZ(3),
  "decision_notes" TEXT,
  "onboarded_member_id" UUID,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "recruitment_applications_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "recruitment_applications_onboarded_member_id_key" UNIQUE ("onboarded_member_id"),
  CONSTRAINT "recruitment_applications_cycle_id_fkey" FOREIGN KEY ("cycle_id") REFERENCES "public"."recruitment_cycles"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "recruitment_applications_cycle_id_status_idx" ON "public"."recruitment_applications" ("cycle_id", "status");
CREATE INDEX "recruitment_applications_preferred_committee_id_idx" ON "public"."recruitment_applications" ("preferred_committee_id");
CREATE TRIGGER "set_recruitment_applications_updated_at" BEFORE UPDATE ON "public"."recruitment_applications" FOR EACH ROW EXECUTE FUNCTION "public"."set_updated_at"();

CREATE TABLE "public"."application_evaluations" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "application_id" UUID NOT NULL,
  "reviewer_user_id" UUID NOT NULL,
  "criteria_ratings" JSONB NOT NULL,
  "private_notes" TEXT,
  "overall_assessment" VARCHAR(64) NOT NULL,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "application_evaluations_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "application_evaluations_application_id_fkey" FOREIGN KEY ("application_id") REFERENCES "public"."recruitment_applications"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "application_evaluations_application_id_idx" ON "public"."application_evaluations" ("application_id");
CREATE TRIGGER "set_application_evaluations_updated_at" BEFORE UPDATE ON "public"."application_evaluations" FOR EACH ROW EXECUTE FUNCTION "public"."set_updated_at"();

CREATE TABLE "public"."application_interviews" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "application_id" UUID NOT NULL,
  "scheduled_at" TIMESTAMPTZ(3) NOT NULL,
  "location_or_meeting" VARCHAR(250) NOT NULL,
  "interviewer_user_id" UUID,
  "status" "public"."interview_status" NOT NULL DEFAULT 'SCHEDULED',
  "private_notes" TEXT,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "application_interviews_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "application_interviews_application_id_fkey" FOREIGN KEY ("application_id") REFERENCES "public"."recruitment_applications"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "application_interviews_application_id_scheduled_at_idx" ON "public"."application_interviews" ("application_id", "scheduled_at");
CREATE TRIGGER "set_application_interviews_updated_at" BEFORE UPDATE ON "public"."application_interviews" FOR EACH ROW EXECUTE FUNCTION "public"."set_updated_at"();

CREATE TABLE "public"."application_status_history" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "application_id" UUID NOT NULL,
  "previous_status" "public"."application_status",
  "new_status" "public"."application_status" NOT NULL,
  "changed_by_id" UUID,
  "note" TEXT,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "application_status_history_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "application_status_history_application_id_fkey" FOREIGN KEY ("application_id") REFERENCES "public"."recruitment_applications"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "application_status_history_application_id_created_at_idx" ON "public"."application_status_history" ("application_id", "created_at");

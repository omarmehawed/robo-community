-- Phase 11: Shared Durable File Storage Metadata (Cloudflare R2) & Competitions Management

CREATE TYPE "storage_visibility" AS ENUM ('PRIVATE', 'PUBLIC');
CREATE TYPE "storage_module" AS ENUM (
  'COMPETITION_SUBMISSION',
  'COMPETITION_RESULT_EVIDENCE',
  'COMPETITION_STAGE_FILE',
  'COMPETITION_COVER',
  'CMS_MEDIA'
);

CREATE TABLE "stored_files" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "storage_key" VARCHAR(300) NOT NULL,
  "original_name" VARCHAR(255) NOT NULL,
  "mime_type" VARCHAR(120) NOT NULL,
  "size_bytes" INTEGER NOT NULL,
  "sha256" VARCHAR(64) NOT NULL,
  "visibility" "storage_visibility" NOT NULL DEFAULT 'PRIVATE',
  "module" "storage_module" NOT NULL,
  "uploaded_by_id" UUID,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "stored_files_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "stored_files_storage_key_key" ON "stored_files"("storage_key");
CREATE INDEX "stored_files_module_visibility_idx" ON "stored_files"("module", "visibility");
CREATE INDEX "stored_files_uploaded_by_id_idx" ON "stored_files"("uploaded_by_id");

-- Phase 11 Enums
CREATE TYPE "competition_status" AS ENUM (
  'DRAFT',
  'SCHEDULED',
  'REGISTRATION_OPEN',
  'REGISTRATION_CLOSED',
  'SELECTION_IN_PROGRESS',
  'ONGOING',
  'COMPLETED',
  'CANCELLED'
);

CREATE TYPE "competition_host_type" AS ENUM (
  'ROBO_ORGANIZED',
  'EXTERNAL_PARTICIPATION',
  'PARTNER_HOSTED'
);

CREATE TYPE "participation_mode" AS ENUM ('INDIVIDUAL', 'TEAM', 'BOTH');

CREATE TYPE "participant_eligibility_policy" AS ENUM (
  'ACTIVE_MEMBERS_ONLY',
  'ACTIVE_WITH_APPROVED_EXCEPTIONS',
  'OPEN_INTERNAL_SELECTION'
);

CREATE TYPE "competition_participation_status" AS ENUM (
  'DRAFT',
  'SUBMITTED',
  'UNDER_REVIEW',
  'ACCEPTED',
  'REJECTED',
  'WITHDRAWN',
  'COMPLETED'
);

CREATE TYPE "competition_stage_status" AS ENUM (
  'UPCOMING',
  'OPEN',
  'IN_REVIEW',
  'COMPLETED',
  'CANCELLED'
);

CREATE TYPE "competition_submission_type" AS ENUM (
  'DOCUMENT',
  'PRESENTATION',
  'VIDEO_LINK',
  'TECHNICAL_REPORT',
  'PROTOTYPE',
  'EXTERNAL_REFERENCE'
);

CREATE TYPE "competition_outcome_type" AS ENUM (
  'PLACEMENT',
  'AWARD',
  'QUALIFICATION',
  'PARTICIPATION_VERIFIED'
);

-- Competitions
CREATE TABLE "competitions" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "slug" VARCHAR(120) NOT NULL,
  "title_en" VARCHAR(180) NOT NULL,
  "title_ar" VARCHAR(180) NOT NULL,
  "short_description_en" TEXT NOT NULL,
  "short_description_ar" TEXT NOT NULL,
  "description_en" TEXT NOT NULL,
  "description_ar" TEXT NOT NULL,
  "category" VARCHAR(64) NOT NULL,
  "host_type" "competition_host_type" NOT NULL DEFAULT 'ROBO_ORGANIZED',
  "organizer_name_en" VARCHAR(160),
  "organizer_name_ar" VARCHAR(160),
  "cover_image_url" TEXT,
  "cover_image_file_id" UUID,
  "starts_at" TIMESTAMPTZ(3) NOT NULL,
  "ends_at" TIMESTAMPTZ(3),
  "registration_opens_at" TIMESTAMPTZ(3),
  "registration_closes_at" TIMESTAMPTZ(3),
  "location_en" VARCHAR(180) NOT NULL,
  "location_ar" VARCHAR(180) NOT NULL,
  "format" "event_format" NOT NULL DEFAULT 'PHYSICAL',
  "participation_mode" "participation_mode" NOT NULL DEFAULT 'BOTH',
  "eligibility_policy" "participant_eligibility_policy" NOT NULL DEFAULT 'ACTIVE_MEMBERS_ONLY',
  "min_team_size" INTEGER,
  "max_team_size" INTEGER,
  "eligibility_en" TEXT,
  "eligibility_ar" TEXT,
  "instructions_en" TEXT,
  "instructions_ar" TEXT,
  "rules_en" TEXT,
  "rules_ar" TEXT,
  "external_links" JSONB,
  "committee_id" UUID,
  "is_public" BOOLEAN NOT NULL DEFAULT false,
  "status" "competition_status" NOT NULL DEFAULT 'DRAFT',
  "internal_notes" TEXT,
  "created_by_id" UUID,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "competitions_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "competitions_slug_key" ON "competitions"("slug");
CREATE INDEX "competitions_is_public_status_starts_at_idx" ON "competitions"("is_public", "status", "starts_at");
CREATE INDEX "competitions_category_status_idx" ON "competitions"("category", "status");
CREATE INDEX "competitions_committee_id_idx" ON "competitions"("committee_id");

-- Competition Stages
CREATE TABLE "competition_stages" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "competition_id" UUID NOT NULL,
  "sort_order" INTEGER NOT NULL DEFAULT 1,
  "title_en" VARCHAR(160) NOT NULL,
  "title_ar" VARCHAR(160) NOT NULL,
  "description_en" TEXT,
  "description_ar" TEXT,
  "instructions_en" TEXT,
  "instructions_ar" TEXT,
  "submission_requirements_en" TEXT,
  "submission_requirements_ar" TEXT,
  "starts_at" TIMESTAMPTZ(3),
  "ends_at" TIMESTAMPTZ(3),
  "status" "competition_stage_status" NOT NULL DEFAULT 'UPCOMING',
  "is_public" BOOLEAN NOT NULL DEFAULT true,
  "results_summary_en" TEXT,
  "results_summary_ar" TEXT,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "competition_stages_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "competition_stages_competition_id_fkey" FOREIGN KEY ("competition_id") REFERENCES "competitions"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX "competition_stages_competition_id_sort_order_idx" ON "competition_stages"("competition_id", "sort_order");

-- Competition Teams
CREATE TABLE "competition_teams" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "competition_id" UUID NOT NULL,
  "name" VARCHAR(120) NOT NULL,
  "description" TEXT,
  "coordinator_member_id" UUID,
  "status" "competition_participation_status" NOT NULL DEFAULT 'SUBMITTED',
  "created_by_id" UUID,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "competition_teams_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "competition_teams_competition_id_fkey" FOREIGN KEY ("competition_id") REFERENCES "competitions"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX "competition_teams_competition_id_name_key" ON "competition_teams"("competition_id", "name");
CREATE INDEX "competition_teams_competition_id_idx" ON "competition_teams"("competition_id");

-- Competition Team Members (partial unique index prevents duplicate active team membership in same competition)
CREATE TABLE "competition_team_members" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "team_id" UUID NOT NULL,
  "competition_id" UUID NOT NULL,
  "member_id" UUID NOT NULL,
  "role_note" VARCHAR(80),
  "joined_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "left_at" TIMESTAMPTZ(3),

  CONSTRAINT "competition_team_members_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "competition_team_members_team_id_fkey" FOREIGN KEY ("team_id") REFERENCES "competition_teams"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX "competition_team_members_team_id_left_at_idx" ON "competition_team_members"("team_id", "left_at");
CREATE INDEX "competition_team_members_competition_id_member_id_left_at_idx" ON "competition_team_members"("competition_id", "member_id", "left_at");
CREATE UNIQUE INDEX "competition_team_members_active_unique" ON "competition_team_members"("competition_id", "member_id") WHERE "left_at" IS NULL;

-- Competition Participations (partial unique indexes prevent duplicate individual or team registrations)
CREATE TABLE "competition_participations" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "competition_id" UUID NOT NULL,
  "member_id" UUID,
  "team_id" UUID,
  "registration_notes" TEXT,
  "submitted_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "participation_status" "competition_participation_status" NOT NULL DEFAULT 'SUBMITTED',
  "eligibility_verified" BOOLEAN NOT NULL DEFAULT false,
  "exception_approved_by_id" UUID,
  "exception_reason" TEXT,
  "approval_status" "approval_status" NOT NULL DEFAULT 'PENDING',
  "reviewed_by_id" UUID,
  "reviewed_at" TIMESTAMPTZ(3),
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "competition_participations_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "competition_participations_competition_id_fkey" FOREIGN KEY ("competition_id") REFERENCES "competitions"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "competition_participations_team_id_fkey" FOREIGN KEY ("team_id") REFERENCES "competition_teams"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX "competition_participations_competition_id_status_idx" ON "competition_participations"("competition_id", "participation_status");
CREATE INDEX "competition_participations_member_id_idx" ON "competition_participations"("member_id");
CREATE INDEX "competition_participations_team_id_idx" ON "competition_participations"("team_id");
CREATE UNIQUE INDEX "competition_participations_individual_unique" ON "competition_participations"("competition_id", "member_id") WHERE "member_id" IS NOT NULL;
CREATE UNIQUE INDEX "competition_participations_team_unique" ON "competition_participations"("competition_id", "team_id") WHERE "team_id" IS NOT NULL;

-- Competition Submissions
CREATE TABLE "competition_submissions" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "competition_id" UUID NOT NULL,
  "participation_id" UUID NOT NULL,
  "stage_id" UUID,
  "submitted_by_id" UUID,
  "title" VARCHAR(180) NOT NULL,
  "submission_type" "competition_submission_type" NOT NULL DEFAULT 'DOCUMENT',
  "description" TEXT NOT NULL,
  "external_url" TEXT,
  "file_id" UUID,
  "review_status" "submission_review_status" NOT NULL DEFAULT 'PENDING',
  "reviewer_user_id" UUID,
  "feedback" TEXT,
  "reviewed_at" TIMESTAMPTZ(3),
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "competition_submissions_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "competition_submissions_competition_id_fkey" FOREIGN KEY ("competition_id") REFERENCES "competitions"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "competition_submissions_participation_id_fkey" FOREIGN KEY ("participation_id") REFERENCES "competition_participations"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "competition_submissions_stage_id_fkey" FOREIGN KEY ("stage_id") REFERENCES "competition_stages"("id") ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE INDEX "competition_submissions_competition_id_review_status_idx" ON "competition_submissions"("competition_id", "review_status");
CREATE INDEX "competition_submissions_participation_id_created_at_idx" ON "competition_submissions"("participation_id", "created_at");
CREATE INDEX "competition_submissions_file_id_idx" ON "competition_submissions"("file_id");

-- Competition Results & Awards
CREATE TABLE "competition_results" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "competition_id" UUID NOT NULL,
  "stage_id" UUID,
  "participation_id" UUID,
  "outcome_type" "competition_outcome_type" NOT NULL DEFAULT 'AWARD',
  "placement_rank" INTEGER,
  "result_title_en" VARCHAR(180) NOT NULL,
  "result_title_ar" VARCHAR(180) NOT NULL,
  "award_name_en" VARCHAR(160),
  "award_name_ar" VARCHAR(160),
  "description_en" TEXT,
  "description_ar" TEXT,
  "evidence_url" TEXT,
  "evidence_file_id" UUID,
  "achieved_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "approval_status" "approval_status" NOT NULL DEFAULT 'PENDING',
  "is_public" BOOLEAN NOT NULL DEFAULT false,
  "approved_by_id" UUID,
  "approved_at" TIMESTAMPTZ(3),
  "achievement_id" UUID,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "competition_results_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "competition_results_competition_id_fkey" FOREIGN KEY ("competition_id") REFERENCES "competitions"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "competition_results_stage_id_fkey" FOREIGN KEY ("stage_id") REFERENCES "competition_stages"("id") ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT "competition_results_participation_id_fkey" FOREIGN KEY ("participation_id") REFERENCES "competition_participations"("id") ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE UNIQUE INDEX "competition_results_achievement_id_key" ON "competition_results"("achievement_id");
CREATE INDEX "competition_results_competition_id_approval_public_idx" ON "competition_results"("competition_id", "approval_status", "is_public");
CREATE INDEX "competition_results_evidence_file_id_idx" ON "competition_results"("evidence_file_id");

-- Competition Point Links (duplicate-award guard linking competition activities to Pending PointTransactions)
CREATE TABLE "competition_point_links" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "competition_id" UUID NOT NULL,
  "member_id" UUID NOT NULL,
  "activity_key" VARCHAR(120) NOT NULL,
  "point_transaction_id" UUID NOT NULL,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "competition_point_links_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "competition_point_links_competition_id_fkey" FOREIGN KEY ("competition_id") REFERENCES "competitions"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX "competition_point_links_point_transaction_id_key" ON "competition_point_links"("point_transaction_id");
CREATE UNIQUE INDEX "competition_point_links_comp_member_activity_key" ON "competition_point_links"("competition_id", "member_id", "activity_key");
CREATE INDEX "competition_point_links_competition_id_idx" ON "competition_point_links"("competition_id");

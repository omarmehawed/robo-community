-- ROBO Ecosystem — Phase 9 Tasks Management Migration
CREATE TYPE "public"."task_priority" AS ENUM ('LOW', 'MEDIUM', 'HIGH', 'URGENT');
CREATE TYPE "public"."task_status" AS ENUM ('DRAFT', 'OPEN', 'IN_PROGRESS', 'SUBMITTED', 'UNDER_REVIEW', 'COMPLETED', 'REJECTED', 'CANCELLED');
CREATE TYPE "public"."submission_review_status" AS ENUM ('PENDING', 'APPROVED', 'REJECTED', 'CHANGES_REQUESTED');

CREATE TABLE "public"."tasks" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "title" VARCHAR(180) NOT NULL,
  "description" TEXT NOT NULL,
  "instructions" TEXT,
  "category" VARCHAR(64) NOT NULL,
  "priority" "public"."task_priority" NOT NULL DEFAULT 'MEDIUM',
  "committee_id" UUID,
  "created_by_id" UUID,
  "starts_at" TIMESTAMPTZ(3),
  "due_at" TIMESTAMPTZ(3),
  "status" "public"."task_status" NOT NULL DEFAULT 'OPEN',
  "proposed_points" INTEGER,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "tasks_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "tasks_status_due_at_idx" ON "public"."tasks" ("status", "due_at");
CREATE INDEX "tasks_committee_id_idx" ON "public"."tasks" ("committee_id");
CREATE TRIGGER "set_tasks_updated_at" BEFORE UPDATE ON "public"."tasks" FOR EACH ROW EXECUTE FUNCTION "public"."set_updated_at"();

CREATE TABLE "public"."task_assignments" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "task_id" UUID NOT NULL,
  "member_id" UUID NOT NULL,
  "status" "public"."task_status" NOT NULL DEFAULT 'OPEN',
  "started_at" TIMESTAMPTZ(3),
  "submitted_at" TIMESTAMPTZ(3),
  "completed_at" TIMESTAMPTZ(3),
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "task_assignments_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "task_assignments_task_id_member_id_key" UNIQUE ("task_id", "member_id"),
  CONSTRAINT "task_assignments_task_id_fkey" FOREIGN KEY ("task_id") REFERENCES "public"."tasks"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "task_assignments_member_id_status_idx" ON "public"."task_assignments" ("member_id", "status");
CREATE TRIGGER "set_task_assignments_updated_at" BEFORE UPDATE ON "public"."task_assignments" FOR EACH ROW EXECUTE FUNCTION "public"."set_updated_at"();

CREATE TABLE "public"."task_submissions" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "assignment_id" UUID NOT NULL,
  "member_id" UUID NOT NULL,
  "description" TEXT NOT NULL,
  "evidence_url" TEXT,
  "review_status" "public"."submission_review_status" NOT NULL DEFAULT 'PENDING',
  "reviewer_user_id" UUID,
  "feedback" TEXT,
  "reviewed_at" TIMESTAMPTZ(3),
  "point_transaction_id" UUID,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "task_submissions_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "task_submissions_point_transaction_id_key" UNIQUE ("point_transaction_id"),
  CONSTRAINT "task_submissions_assignment_id_fkey" FOREIGN KEY ("assignment_id") REFERENCES "public"."task_assignments"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "task_submissions_assignment_id_created_at_idx" ON "public"."task_submissions" ("assignment_id", "created_at");

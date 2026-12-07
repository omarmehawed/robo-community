-- Add justified composite indexes for actual WHERE + ORDER BY query patterns across ROBO modules

CREATE INDEX "sessions_revoked_at_expires_at_idx"
  ON "sessions"("revoked_at", "expires_at");

CREATE INDEX "audit_logs_result_created_at_idx"
  ON "audit_logs"("result", "created_at");

CREATE INDEX "members_status_joined_at_idx"
  ON "members"("status", "joined_at");

DROP INDEX IF EXISTS "recruitment_applications_preferred_committee_id_idx";
CREATE INDEX "recruitment_applications_preferred_committee_id_created_at_idx"
  ON "recruitment_applications"("preferred_committee_id", "created_at");
CREATE INDEX "recruitment_applications_created_at_idx"
  ON "recruitment_applications"("created_at");

CREATE INDEX "point_transactions_member_id_created_at_idx"
  ON "point_transactions"("member_id", "created_at");

DROP INDEX IF EXISTS "achievements_approval_status_is_public_idx";
CREATE INDEX "achievements_approval_status_is_public_achieved_at_idx"
  ON "achievements"("approval_status", "is_public", "achieved_at");
CREATE INDEX "achievements_committee_id_achieved_at_idx"
  ON "achievements"("committee_id", "achieved_at");

DROP INDEX IF EXISTS "tasks_committee_id_idx";
CREATE INDEX "tasks_committee_id_created_at_idx"
  ON "tasks"("committee_id", "created_at");

CREATE INDEX "task_submissions_review_status_created_at_idx"
  ON "task_submissions"("review_status", "created_at");

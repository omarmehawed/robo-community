-- Revoke any outstanding admin-issued single-use recovery tokens
-- after replacing the admin recovery-link flow with direct password reset.
UPDATE "password_reset_tokens"
SET "revoked_at" = NOW()
WHERE "created_by_id" IS NOT NULL
  AND "used_at" IS NULL
  AND "revoked_at" IS NULL;

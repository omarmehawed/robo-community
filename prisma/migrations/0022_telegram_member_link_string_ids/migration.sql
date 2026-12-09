-- Preserve all existing TelegramMemberLink rows, unique constraints, and user associations
-- while migrating telegram_user_id from signed 64-bit BIGINT to TEXT and adding telegram_oidc_sub.

ALTER TABLE "telegram_member_links"
  ALTER COLUMN "telegram_user_id" TYPE TEXT USING "telegram_user_id"::text;

ALTER TABLE "telegram_member_links"
  ADD COLUMN IF NOT EXISTS "telegram_oidc_sub" TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS "telegram_member_links_telegram_oidc_sub_key"
  ON "telegram_member_links"("telegram_oidc_sub");

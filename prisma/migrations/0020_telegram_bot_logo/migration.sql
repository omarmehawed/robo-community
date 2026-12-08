-- Add bot_logo_file_id to telegram_bot_configs for ROBO Telegram Bot Setup branding
ALTER TABLE "telegram_bot_configs"
  ADD COLUMN IF NOT EXISTS "bot_logo_file_id" UUID;

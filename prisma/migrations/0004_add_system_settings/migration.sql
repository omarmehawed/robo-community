-- ROBO Ecosystem — Phase 5 System Settings Foundation Migration
-- Additive migration only. Does NOT drop, alter, or overwrite any existing tables or data.

CREATE TABLE "public"."system_settings" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "key" VARCHAR(96) NOT NULL,
  "category" VARCHAR(48) NOT NULL,
  "value" JSONB NOT NULL,
  "updated_by_id" UUID,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "system_settings_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "system_settings_key_key" UNIQUE ("key"),
  CONSTRAINT "system_settings_updated_by_id_fkey" FOREIGN KEY ("updated_by_id") REFERENCES "public"."users"("id") ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE INDEX "system_settings_category_idx" ON "public"."system_settings" ("category");

CREATE TRIGGER "set_system_settings_updated_at"
  BEFORE UPDATE ON "public"."system_settings"
  FOR EACH ROW
  EXECUTE FUNCTION "public"."set_updated_at"();

-- ROBO Ecosystem — Phase 10 Events & Attendance Management Migration
CREATE TYPE "public"."event_format" AS ENUM ('PHYSICAL', 'ONLINE', 'HYBRID');
CREATE TYPE "public"."event_status" AS ENUM ('DRAFT', 'SCHEDULED', 'PUBLISHED', 'REGISTRATION_OPEN', 'REGISTRATION_CLOSED', 'ONGOING', 'COMPLETED', 'CANCELLED');
CREATE TYPE "public"."event_registration_mode" AS ENUM ('OPEN', 'RESTRICTED', 'INTERNAL_ONLY', 'DISABLED');
CREATE TYPE "public"."registration_status" AS ENUM ('REGISTERED', 'APPROVED', 'REJECTED', 'CANCELLED');
CREATE TYPE "public"."attendance_status" AS ENUM ('PRESENT', 'ABSENT', 'LATE', 'EXCUSED');
CREATE TYPE "public"."attendance_method" AS ENUM ('MANUAL', 'ORGANIZER_CHECKIN');

CREATE TABLE "public"."events" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "slug" VARCHAR(100) NOT NULL,
  "title_en" VARCHAR(160) NOT NULL,
  "title_ar" VARCHAR(160) NOT NULL,
  "short_description_en" TEXT NOT NULL,
  "short_description_ar" TEXT NOT NULL,
  "description_en" TEXT NOT NULL,
  "description_ar" TEXT NOT NULL,
  "cover_image_url" TEXT,
  "category" VARCHAR(64) NOT NULL,
  "committee_id" UUID,
  "starts_at" TIMESTAMPTZ(3) NOT NULL,
  "ends_at" TIMESTAMPTZ(3),
  "location_en" VARCHAR(180) NOT NULL,
  "location_ar" VARCHAR(180) NOT NULL,
  "format" "public"."event_format" NOT NULL DEFAULT 'PHYSICAL',
  "capacity" INTEGER,
  "registration_mode" "public"."event_registration_mode" NOT NULL DEFAULT 'OPEN',
  "registration_opens_at" TIMESTAMPTZ(3),
  "registration_closes_at" TIMESTAMPTZ(3),
  "status" "public"."event_status" NOT NULL DEFAULT 'DRAFT',
  "is_public" BOOLEAN NOT NULL DEFAULT false,
  "attendance_points" INTEGER,
  "created_by_id" UUID,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "events_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "events_slug_key" UNIQUE ("slug")
);
CREATE INDEX "events_is_public_status_starts_at_idx" ON "public"."events" ("is_public", "status", "starts_at");
CREATE TRIGGER "set_events_updated_at" BEFORE UPDATE ON "public"."events" FOR EACH ROW EXECUTE FUNCTION "public"."set_updated_at"();

CREATE TABLE "public"."event_registrations" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "event_id" UUID NOT NULL,
  "member_id" UUID,
  "guest_name" VARCHAR(120),
  "guest_contact" VARCHAR(160),
  "status" "public"."registration_status" NOT NULL DEFAULT 'REGISTERED',
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "event_registrations_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "event_registrations_event_id_member_id_key" UNIQUE ("event_id", "member_id"),
  CONSTRAINT "event_registrations_event_id_fkey" FOREIGN KEY ("event_id") REFERENCES "public"."events"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "event_registrations_event_id_status_idx" ON "public"."event_registrations" ("event_id", "status");

CREATE TABLE "public"."event_attendances" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "event_id" UUID NOT NULL,
  "member_id" UUID,
  "registration_id" UUID,
  "status" "public"."attendance_status" NOT NULL DEFAULT 'PRESENT',
  "checked_in_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "recorded_by_id" UUID,
  "method" "public"."attendance_method" NOT NULL DEFAULT 'MANUAL',
  "point_transaction_id" UUID,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "event_attendances_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "event_attendances_event_id_member_id_key" UNIQUE ("event_id", "member_id"),
  CONSTRAINT "event_attendances_point_transaction_id_key" UNIQUE ("point_transaction_id"),
  CONSTRAINT "event_attendances_event_id_fkey" FOREIGN KEY ("event_id") REFERENCES "public"."events"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "event_attendances_event_id_status_idx" ON "public"."event_attendances" ("event_id", "status");
CREATE TRIGGER "set_event_attendances_updated_at" BEFORE UPDATE ON "public"."event_attendances" FOR EACH ROW EXECUTE FUNCTION "public"."set_updated_at"();

CREATE TABLE "public"."attendance_correction_logs" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "attendance_id" UUID NOT NULL,
  "previous_status" "public"."attendance_status" NOT NULL,
  "new_status" "public"."attendance_status" NOT NULL,
  "corrected_by_id" UUID,
  "reason" TEXT NOT NULL,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "attendance_correction_logs_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "attendance_correction_logs_attendance_id_fkey" FOREIGN KEY ("attendance_id") REFERENCES "public"."event_attendances"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "attendance_correction_logs_attendance_id_created_at_idx" ON "public"."attendance_correction_logs" ("attendance_id", "created_at");

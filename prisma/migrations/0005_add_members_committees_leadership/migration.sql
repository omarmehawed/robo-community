-- ROBO Ecosystem — Phase 6 Members, Committees & Leadership Management Migration
-- Additive migration only. Does NOT drop, alter, or overwrite any existing tables or data.

CREATE TYPE "public"."membership_status" AS ENUM (
  'ACTIVE',
  'INACTIVE',
  'ALUMNI'
);

CREATE TYPE "public"."leadership_position" AS ENUM (
  'BOARD_HEAD',
  'BOARD_VICE_HEAD',
  'COMMITTEE_HEAD',
  'COMMITTEE_VICE_HEAD'
);

CREATE TABLE "public"."committees" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "code" VARCHAR(24) NOT NULL,
  "slug" VARCHAR(32) NOT NULL,
  "name_en" VARCHAR(120) NOT NULL,
  "name_ar" VARCHAR(120) NOT NULL,
  "description_en" TEXT NOT NULL,
  "description_ar" TEXT NOT NULL,
  "category" VARCHAR(24) NOT NULL,
  "is_active" BOOLEAN NOT NULL DEFAULT true,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "committees_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "committees_code_key" UNIQUE ("code"),
  CONSTRAINT "committees_slug_key" UNIQUE ("slug")
);

CREATE TRIGGER "set_committees_updated_at"
  BEFORE UPDATE ON "public"."committees"
  FOR EACH ROW
  EXECUTE FUNCTION "public"."set_updated_at"();

CREATE TABLE "public"."members" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "member_code" VARCHAR(32) NOT NULL,
  "user_id" UUID,
  "full_name_en" VARCHAR(120) NOT NULL,
  "full_name_ar" VARCHAR(120) NOT NULL,
  "avatar_url" TEXT,
  "phone" VARCHAR(32),
  "university_id" VARCHAR(64),
  "status" "public"."membership_status" NOT NULL DEFAULT 'ACTIVE',
  "joined_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "members_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "members_member_code_key" UNIQUE ("member_code"),
  CONSTRAINT "members_user_id_key" UNIQUE ("user_id"),
  CONSTRAINT "members_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE INDEX "members_status_idx" ON "public"."members" ("status");
CREATE INDEX "members_full_name_en_idx" ON "public"."members" ("full_name_en");

CREATE TRIGGER "set_members_updated_at"
  BEFORE UPDATE ON "public"."members"
  FOR EACH ROW
  EXECUTE FUNCTION "public"."set_updated_at"();

CREATE TABLE "public"."committee_memberships" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "member_id" UUID NOT NULL,
  "committee_id" UUID NOT NULL,
  "started_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "ended_at" TIMESTAMPTZ(3),
  "assigned_by_id" UUID,
  "reason" TEXT,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "committee_memberships_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "committee_memberships_member_id_fkey" FOREIGN KEY ("member_id") REFERENCES "public"."members"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "committee_memberships_committee_id_fkey" FOREIGN KEY ("committee_id") REFERENCES "public"."committees"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "committee_memberships_assigned_by_id_fkey" FOREIGN KEY ("assigned_by_id") REFERENCES "public"."users"("id") ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE INDEX "committee_memberships_member_id_ended_at_idx" ON "public"."committee_memberships" ("member_id", "ended_at");
CREATE INDEX "committee_memberships_committee_id_ended_at_idx" ON "public"."committee_memberships" ("committee_id", "ended_at");

-- Strict business rule enforced at PostgreSQL engine layer:
-- Each member can belong to ONE active committee only (ended_at IS NULL).
CREATE UNIQUE INDEX "uq_committee_memberships_one_active_per_member"
  ON "public"."committee_memberships" ("member_id")
  WHERE "ended_at" IS NULL;

CREATE TABLE "public"."leadership_assignments" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "member_id" UUID NOT NULL,
  "position" "public"."leadership_position" NOT NULL,
  "committee_id" UUID,
  "started_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "ended_at" TIMESTAMPTZ(3),
  "assigned_by_id" UUID,
  "notes" TEXT,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "leadership_assignments_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "leadership_assignments_member_id_fkey" FOREIGN KEY ("member_id") REFERENCES "public"."members"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "leadership_assignments_committee_id_fkey" FOREIGN KEY ("committee_id") REFERENCES "public"."committees"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "leadership_assignments_assigned_by_id_fkey" FOREIGN KEY ("assigned_by_id") REFERENCES "public"."users"("id") ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT "chk_leadership_position_committee_scope" CHECK (
    ("position" IN ('BOARD_HEAD', 'BOARD_VICE_HEAD') AND "committee_id" IS NULL)
    OR ("position" IN ('COMMITTEE_HEAD', 'COMMITTEE_VICE_HEAD') AND "committee_id" IS NOT NULL)
  )
);

CREATE INDEX "leadership_assignments_member_id_ended_at_idx" ON "public"."leadership_assignments" ("member_id", "ended_at");
CREATE INDEX "leadership_assignments_position_ended_at_idx" ON "public"."leadership_assignments" ("position", "ended_at");
CREATE INDEX "leadership_assignments_committee_id_ended_at_idx" ON "public"."leadership_assignments" ("committee_id", "ended_at");

-- One active occupant per Board leadership slot
CREATE UNIQUE INDEX "uq_leadership_one_active_board_slot"
  ON "public"."leadership_assignments" ("position")
  WHERE "ended_at" IS NULL AND "committee_id" IS NULL;

-- One active Head and one active Vice Head per committee
CREATE UNIQUE INDEX "uq_leadership_one_active_committee_slot"
  ON "public"."leadership_assignments" ("committee_id", "position")
  WHERE "ended_at" IS NULL AND "committee_id" IS NOT NULL;

CREATE TABLE "public"."membership_status_history" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "member_id" UUID NOT NULL,
  "previous_status" "public"."membership_status",
  "new_status" "public"."membership_status" NOT NULL,
  "changed_by_id" UUID,
  "reason" TEXT,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "membership_status_history_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "membership_status_history_member_id_fkey" FOREIGN KEY ("member_id") REFERENCES "public"."members"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "membership_status_history_changed_by_id_fkey" FOREIGN KEY ("changed_by_id") REFERENCES "public"."users"("id") ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE INDEX "membership_status_history_member_id_created_at_idx"
  ON "public"."membership_status_history" ("member_id", "created_at");

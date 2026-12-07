-- Phase 13: Structured CMS & Public Content Finalization

CREATE TYPE "cms_publish_status" AS ENUM (
  'DRAFT',
  'IN_REVIEW',
  'APPROVED',
  'SCHEDULED',
  'PUBLISHED',
  'ARCHIVED'
);

CREATE TABLE "cms_pages" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "page_key" VARCHAR(64) NOT NULL,
  "status" "cms_publish_status" NOT NULL DEFAULT 'DRAFT',
  "published_version" INTEGER,
  "scheduled_publish_at" TIMESTAMPTZ(3),
  "draft_content_en" JSONB NOT NULL DEFAULT '{"blocks":[]}',
  "draft_content_ar" JSONB NOT NULL DEFAULT '{"blocks":[]}',
  "published_content_en" JSONB,
  "published_content_ar" JSONB,
  "translation_complete_en" BOOLEAN NOT NULL DEFAULT false,
  "translation_complete_ar" BOOLEAN NOT NULL DEFAULT false,
  "seo_config" JSONB NOT NULL DEFAULT '{}',
  "updated_by_id" UUID,
  "published_by_id" UUID,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "cms_pages_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "cms_pages_page_key_key" ON "cms_pages"("page_key");
CREATE INDEX "cms_pages_status_idx" ON "cms_pages"("status");

CREATE TABLE "cms_committee_editorials" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "committee_id" UUID NOT NULL,
  "public_intro_en" TEXT,
  "public_intro_ar" TEXT,
  "public_description_en" TEXT,
  "public_description_ar" TEXT,
  "responsibilities_en" JSONB NOT NULL DEFAULT '[]',
  "responsibilities_ar" JSONB NOT NULL DEFAULT '[]',
  "hero_image_file_id" UUID,
  "status" "cms_publish_status" NOT NULL DEFAULT 'DRAFT',
  "published_snapshot" JSONB,
  "updated_by_id" UUID,
  "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "cms_committee_editorials_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "cms_committee_editorials_committee_id_key" ON "cms_committee_editorials"("committee_id");

CREATE TABLE "cms_partners" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "name_en" VARCHAR(160) NOT NULL,
  "name_ar" VARCHAR(160) NOT NULL,
  "description_en" TEXT,
  "description_ar" TEXT,
  "logo_url" TEXT,
  "logo_file_id" UUID,
  "website_url" TEXT,
  "category" VARCHAR(64),
  "sort_order" INTEGER NOT NULL DEFAULT 1,
  "status" "cms_publish_status" NOT NULL DEFAULT 'DRAFT',
  "approved_by_id" UUID,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "cms_partners_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "cms_partners_status_sort_order_idx" ON "cms_partners"("status", "sort_order");

CREATE TABLE "cms_site_navigation" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "singleton_key" VARCHAR(24) NOT NULL DEFAULT 'DEFAULT',
  "status" "cms_publish_status" NOT NULL DEFAULT 'DRAFT',
  "draft_data" JSONB NOT NULL DEFAULT '{}',
  "published_data" JSONB,
  "updated_by_id" UUID,
  "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "cms_site_navigation_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "cms_site_navigation_singleton_key_key" ON "cms_site_navigation"("singleton_key");

CREATE TABLE "cms_media_assets" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "file_id" UUID NOT NULL,
  "alt_text_en" VARCHAR(240) NOT NULL,
  "alt_text_ar" VARCHAR(240) NOT NULL,
  "caption_en" TEXT,
  "caption_ar" TEXT,
  "tags" JSONB NOT NULL DEFAULT '[]',
  "is_published" BOOLEAN NOT NULL DEFAULT true,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "cms_media_assets_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "cms_media_assets_file_id_key" ON "cms_media_assets"("file_id");

CREATE TABLE "cms_revisions" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "target_type" VARCHAR(48) NOT NULL,
  "target_id" UUID NOT NULL,
  "revision_number" INTEGER NOT NULL,
  "editor_user_id" UUID,
  "previous_snapshot" JSONB,
  "next_snapshot" JSONB NOT NULL,
  "publish_status" "cms_publish_status" NOT NULL,
  "note" TEXT,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "cms_revisions_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "cms_revisions_target_type_target_id_revision_number_key" ON "cms_revisions"("target_type", "target_id", "revision_number");
CREATE INDEX "cms_revisions_target_type_target_id_created_at_idx" ON "cms_revisions"("target_type", "target_id", "created_at");

-- Add Student academic fields to users table
ALTER TABLE "users"
  ADD COLUMN IF NOT EXISTS "academic_id" VARCHAR(64),
  ADD COLUMN IF NOT EXISTS "academic_year" VARCHAR(32),
  ADD COLUMN IF NOT EXISTS "faculty" VARCHAR(120),
  ADD COLUMN IF NOT EXISTS "department" VARCHAR(120);

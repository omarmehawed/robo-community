-- Add optional unique email column to users for email-based authentication and SUPER_ADMIN bootstrap
ALTER TABLE "users" ADD COLUMN "email" VARCHAR(254);

CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

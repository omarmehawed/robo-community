-- =============================================================================
-- ROBO Ecosystem — Local PostgreSQL Setup SQL (Phase 1)
--
-- Review this script before executing it as a PostgreSQL superuser, e.g.:
--   sudo -u postgres psql -f docs/database/setup.sql
--
-- IMPORTANT: Replace 'REPLACE_WITH_STRONG_PASSWORD' before running.
-- =============================================================================

-- 1. Create dedicated application role (with CREATEDB for local Prisma shadow DB)
--    Note: In production, do NOT grant CREATEDB to the runtime application role.
CREATE ROLE robo_app WITH
  LOGIN
  PASSWORD 'REPLACE_WITH_STRONG_PASSWORD'
  CREATEDB
  NOSUPERUSER
  NOCREATEROLE;

-- 2. Create separate development and test databases owned by robo_app
CREATE DATABASE robo_dev
  OWNER robo_app
  ENCODING 'UTF8'
  TEMPLATE template0;

CREATE DATABASE robo_test
  OWNER robo_app
  ENCODING 'UTF8'
  TEMPLATE template0;

-- 3. Restrict public access and grant explicit database privileges
REVOKE ALL ON DATABASE robo_dev FROM PUBLIC;
REVOKE ALL ON DATABASE robo_test FROM PUBLIC;

GRANT CONNECT, TEMPORARY ON DATABASE robo_dev TO robo_app;
GRANT CONNECT, TEMPORARY ON DATABASE robo_test TO robo_app;

-- 4. Grant schema privileges inside robo_dev
\connect robo_dev
REVOKE CREATE ON SCHEMA public FROM PUBLIC;
GRANT USAGE, CREATE ON SCHEMA public TO robo_app;
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO robo_app;
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT USAGE, SELECT ON SEQUENCES TO robo_app;

-- 5. Grant schema privileges inside robo_test
\connect robo_test
REVOKE CREATE ON SCHEMA public FROM PUBLIC;
GRANT USAGE, CREATE ON SCHEMA public TO robo_app;
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO robo_app;
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT USAGE, SELECT ON SEQUENCES TO robo_app;

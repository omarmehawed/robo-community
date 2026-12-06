import { existsSync } from "node:fs";
import path from "node:path";
import { defineConfig } from "prisma/config";

// Load local .env file when present (Node 22+ built-in, no dotenv package required).
// In production (e.g. Vercel), environment variables are injected by the platform.
const envFilePath = path.resolve(process.cwd(), ".env");
if (existsSync(envFilePath) && typeof process.loadEnvFile === "function") {
  process.loadEnvFile(envFilePath);
}

// Prefer DIRECT_URL for Prisma CLI operations (migrations/introspection) on serverless
// PostgreSQL providers (Neon, Supabase, PgBouncer), falling back to DATABASE_URL.
const migrationUrl = process.env.DIRECT_URL ?? process.env.DATABASE_URL ?? "";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    url: migrationUrl,
  },
});

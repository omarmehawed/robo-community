# Deployment Preparation — Vercel / Serverless

> Do not deploy to production without explicit authorization.

## 1. Target Architecture

ROBO Ecosystem is configured for **Vercel / Serverless** deployment:

- Standard Next.js build (`pnpm build`, no `output: "standalone"` required).
- HTTPS enforced by Vercel + `Strict-Transport-Security` header enabled automatically when `NODE_ENV=production`.
- Structured JSON logs written to stdout (`LOG_LEVEL=info` by default in production).

## 2. Production Environment Variables

Configure these in the Vercel Project Settings (mark secrets as encrypted/sensitive):

| Variable              | Required          | Scope           | Notes                                                                          |
| --------------------- | ----------------- | --------------- | ------------------------------------------------------------------------------ |
| `NODE_ENV`            | Yes               | Production      | Set to `production` (automatic on Vercel)                                      |
| `APP_URL`             | Yes               | Server          | Canonical `https://...` domain                                                 |
| `NEXT_PUBLIC_APP_URL` | Yes               | Client + Server | Canonical `https://...` domain                                                 |
| `DATABASE_URL`        | Yes               | Server          | **Pooled** PostgreSQL URL (e.g., Neon Pooler / Supabase Supavisor / PgBouncer) |
| `DIRECT_URL`          | Yes (with pooler) | Build/CI        | **Direct** non-pooled PostgreSQL URL for `prisma migrate deploy`               |
| `LOG_LEVEL`           | Optional          | Server          | Defaults to `info` in production                                               |

Reserved variables (`AUTH_SECRET`, `R2_*`, `TELEGRAM_*`) will be required in their respective future phases.

## 3. Production Database Least Privilege

In production, separate two PostgreSQL roles:

1. **Migration role** (used by `DIRECT_URL` in CI/release): owns schema / can run DDL.
2. **Runtime role** (`robo_app` used by `DATABASE_URL` in Vercel): `CONNECT`, `USAGE`, `SELECT`, `INSERT`, `UPDATE`, `DELETE` only — no `CREATEDB`, no `CREATE` on schema, no `SUPERUSER`.

## 4. Safe Production Migration Procedure

1. Take or verify an automated database snapshot/backup before applying schema changes.
2. Run `pnpm db:migrate:deploy` from CI/CD (with `DIRECT_URL` set) **before** shifting traffic to the new release.
3. Prefer backward-compatible expand-and-contract migrations so rolling serverless instances do not fail mid-deploy.
4. **Never** run `prisma db push` or `prisma migrate reset` against production.
5. Verify `/api/health` returns `200` with `checks.database.status: "up"` after deployment.

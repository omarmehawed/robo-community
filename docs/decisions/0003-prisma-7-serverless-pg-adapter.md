# ADR-0003: Prisma 7.10 Stable with `@prisma/adapter-pg` for Vercel Serverless

## Context

Phase 1 requires PostgreSQL + Prisma configured for **Vercel / serverless** hosting. At implementation time, npm's `prisma@latest` tag pointed to `8.0.0-rc.40` (pre-release), whereas `7.10.1` is the latest stable release.

## Selected Approach

- Pin `prisma`, `@prisma/client`, and `@prisma/adapter-pg` to stable `7.10.1`.
- Use `prisma.config.ts` (Prisma 7 standard) with `DIRECT_URL` preferred for migrations and fallback to `DATABASE_URL`.
- Use `@prisma/adapter-pg` with a conservative `pg.Pool` (`max: 5` in prod) cached on `globalThis` via `src/lib/prisma/client.ts`.
- Map `camelCase` Prisma fields to `snake_case` PostgreSQL columns using `@map` / `@@map`.

## Alternatives Considered

- Adopting `prisma@8.0.0-rc.40` pre-release.
- Assuming a long-lived persistent Node.js server (`output: "standalone"` + large pool).

## Reason

Pre-release ORMs carry breaking-change risk for a long-term foundation. Serverless deployments require pooled runtime connections (`DATABASE_URL`) and direct connections (`DIRECT_URL`) for Prisma Migrate advisory locks.

## Consequences

- Generated Prisma client lives in `src/generated/prisma/` (gitignored, regenerated on `postinstall`).
- Production deployments on Vercel must configure both `DATABASE_URL` (pooled) and `DIRECT_URL` (direct) when using a transaction pooler.

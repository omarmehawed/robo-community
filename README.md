# ROBO Ecosystem

Unified full-stack community management platform for **ROBO** — a student-led technology community focused on robotics, engineering, innovation, hardware/software development, technical training, competitions, and community management.

> **Current Stage:** Phase 1 — Project Foundation & Architecture.
> Business modules (Auth, Members, Committees, Recruitment, Points, Ranks, Tasks, Events, Attendance, Competitions, Telegram, CMS) will be built in their dedicated phases. Projects Management and LMS are explicitly deferred.

---

## Technology Stack

- **Framework:** Next.js 16.5 (App Router, Full-stack unified application)
- **UI & Styling:** React 19.3, TypeScript 6.0 (strict), Tailwind CSS 4.3
- **Database & ORM:** PostgreSQL + Prisma 7.10 (`@prisma/adapter-pg` + `pg`)
- **Validation:** Zod 4.6
- **Testing:** Vitest 5 (unit & integration), Playwright (E2E)
- **Package Manager:** `pnpm` (12.x) — do not mix npm or yarn lockfiles
- **Target Hosting:** Vercel / Serverless deployment (pooled runtime URL + direct migration URL)

---

## System Architecture Overview

ROBO Ecosystem follows a **Modular Monolith** architecture inside a single deployable Next.js application:

- **Presentation Layer (`src/app`, `src/components`):** Pages, layouts, UI states, and Route Handlers. Server Components by default; never accesses Prisma directly.
- **Application Layer (`src/modules/*/services`, `actions`):** Use cases, workflows, and transaction boundaries.
- **Domain Layer (`src/modules/*/schemas`, `types`, `constants`):** Domain contracts and validation rules.
- **Infrastructure Layer (`src/lib/*`, `src/modules/*/repositories`):** Centralized Prisma Client, structured logging, error normalization, HTTP helpers, and future R2/Telegram adapters.

See [docs/architecture/system-architecture.md](docs/architecture/system-architecture.md) for full details.

---

## Prerequisites

- **Node.js** `>= 22.12.0` (tested on Node 24)
- **pnpm** `12.x` (`corepack enable` or standalone install)
- **PostgreSQL** `15+` (local instance or managed serverless PostgreSQL)

---

## Installation

```bash
pnpm install
```

`postinstall` automatically runs `prisma generate` to build the Prisma Client into `src/generated/prisma/`.

---

## Environment Configuration

1. Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```
2. Fill in the Phase 1 required variables:
   - `NODE_ENV` (`development` | `test` | `production`)
   - `APP_URL` (e.g. `http://localhost:3000`)
   - `NEXT_PUBLIC_APP_URL` (e.g. `http://localhost:3000`)
   - `DATABASE_URL` (pooled PostgreSQL runtime URL)
3. Optionally configure `DIRECT_URL` (for migrations when using a pooler), `TEST_DATABASE_URL` (for integration tests), and `LOG_LEVEL`.

Variables for Auth, Cloudflare R2, and Telegram are reserved for later phases and are not read in Phase 1. Never commit `.env`.

---

## Database Setup

Review and execute [docs/database/setup.sql](docs/database/setup.sql) as a PostgreSQL superuser to create the `robo_app` role and the `robo_dev` and `robo_test` databases.

Then apply the baseline migration:

```bash
pnpm db:migrate:dev
```

See [docs/database/database-guidelines.md](docs/database/database-guidelines.md) for naming conventions, migration rules, and serverless pooling details.

---

## Prisma Commands

| Command                  | Purpose                                                       |
| ------------------------ | ------------------------------------------------------------- |
| `pnpm db:generate`       | Regenerate Prisma Client                                      |
| `pnpm db:migrate:dev`    | Create/apply migrations in local development                  |
| `pnpm db:migrate:deploy` | Apply pending migrations in staging/production                |
| `pnpm db:migrate:status` | Inspect migration history status                              |
| `pnpm db:seed`           | Run idempotent production-safe seed (`-- --dev` for dev seed) |
| `pnpm db:studio`         | Open Prisma Studio                                            |

---

## Development Commands

| Command             | Purpose                                                  |
| ------------------- | -------------------------------------------------------- |
| `pnpm dev`          | Start Next.js development server                         |
| `pnpm typecheck`    | Run strict TypeScript check (`tsc --noEmit`)             |
| `pnpm lint`         | Run ESLint (including module boundary checks)            |
| `pnpm lint:fix`     | Auto-fix lint issues                                     |
| `pnpm format`       | Format codebase with Prettier                            |
| `pnpm format:check` | Verify formatting                                        |
| `pnpm verify`       | Run typecheck, lint, format check, unit tests, and build |

---

## Testing Commands

| Command                 | Purpose                                                                                 |
| ----------------------- | --------------------------------------------------------------------------------------- |
| `pnpm test`             | Run all Vitest unit + integration tests                                                 |
| `pnpm test:unit`        | Run unit tests (`tests/unit`)                                                           |
| `pnpm test:integration` | Run integration tests (`tests/integration`; set `TEST_DATABASE_URL` for live DB checks) |
| `pnpm test:e2e`         | Run Playwright end-to-end tests (`tests/e2e`, requires prior `pnpm build`)              |

---

## Build & Deployment Preparation

```bash
pnpm build
pnpm start
```

For Vercel serverless deployment procedures, pooled vs. direct database URLs, and production migration safety, see [docs/setup/deployment.md](docs/setup/deployment.md).

---

## Project Structure

```text
├── prisma/
│   ├── schema.prisma          # Prisma 7 datasource + generator (no business models yet)
│   ├── migrations/            # Version-controlled SQL migrations
│   ├── seed.ts                # Repeatable seed entrypoint
│   └── seed/                  # Production vs. development seed separation
├── prisma.config.ts           # Prisma 7 CLI configuration (DIRECT_URL fallback to DATABASE_URL)
├── src/
│   ├── app/                   # Next.js App Router (routes, layouts, boundaries, API handlers)
│   ├── modules/               # Independent business modules (Phase 1: system, health)
│   ├── components/            # Reusable presentation components (Phase 1: layouts)
│   ├── lib/                   # Shared infrastructure (prisma, errors, logging, http, validation)
│   ├── config/                # Validated env config & site metadata
│   ├── i18n/                  # Locale config, RTL/LTR helpers, Intl formatters, en/ar catalogs
│   └── styles/                # Provisional design tokens & centralized font loader
├── tests/                     # unit/, integration/, e2e/
└── docs/                      # architecture/, database/, setup/, decisions/
```

# robo-community

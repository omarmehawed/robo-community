# Development Setup Guide — ROBO Ecosystem

Follow these steps to run ROBO Ecosystem locally from a fresh clone.

## 1. Prerequisites

- **Node.js** `>= 22.12.0` (`node -v`)
- **pnpm** `12.x` (`pnpm -v`)
- **PostgreSQL** `15+` running locally (`pg_isready`)

## 2. Install Dependencies

```bash
pnpm install
```

This installs all packages and automatically runs `prisma generate`.

## 3. Provision Local PostgreSQL Databases

1. Open [docs/database/setup.sql](../database/setup.sql) and replace `REPLACE_WITH_STRONG_PASSWORD` with a strong local password.
2. Execute it as your PostgreSQL superuser:
   ```bash
   sudo -u postgres psql -f docs/database/setup.sql
   ```
   This creates:
   - Role: `robo_app`
   - Development database: `robo_dev`
   - Test database: `robo_test`

## 4. Configure Environment Variables

```bash
cp .env.example .env
```

Update `.env` with the password you set in step 3:

```env
NODE_ENV="development"
NEXT_PUBLIC_APP_URL="http://localhost:3000"
APP_URL="http://localhost:3000"
DATABASE_URL="postgresql://robo_app:<YOUR_PASSWORD>@localhost:5432/robo_dev?schema=public"
DIRECT_URL="postgresql://robo_app:<YOUR_PASSWORD>@localhost:5432/robo_dev?schema=public"
TEST_DATABASE_URL="postgresql://robo_app:<YOUR_PASSWORD>@localhost:5432/robo_test?schema=public"
LOG_LEVEL="debug"
```

## 5. Run Baseline Migrations & Seed

```bash
# Apply migrations to robo_dev
pnpm db:migrate:dev

# Verify migration status
pnpm db:migrate:status

# Run baseline seed check
pnpm db:seed

# Apply migrations to robo_test (for integration tests)
DIRECT_URL="$TEST_DATABASE_URL" DATABASE_URL="$TEST_DATABASE_URL" pnpm db:migrate:deploy
```

## 6. Start the Development Server

```bash
pnpm dev
```

Verify:

- Home page: `http://localhost:3000`
- Health check: `http://localhost:3000/api/health` (returns HTTP 200 with `database.status: "up"` once PostgreSQL is configured)

## 7. Run Checks & Tests

```bash
pnpm typecheck
pnpm lint
pnpm format:check
pnpm test:unit
TEST_DATABASE_URL="postgresql://robo_app:<YOUR_PASSWORD>@localhost:5432/robo_test?schema=public" pnpm test:integration
pnpm build
pnpm test:e2e
```

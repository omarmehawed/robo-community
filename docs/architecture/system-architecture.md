# System Architecture — ROBO Ecosystem

## 1. Architectural Approach: Modular Monolith

ROBO Ecosystem is built as a **Modular Monolith** inside a single deployable Next.js (App Router) application.

- One codebase, one deployment unit, one PostgreSQL database.
- Strict internal boundaries between independent business modules under `src/modules/<module>/`.
- No separate backend framework, no microservices, no separate frontend app.

## 2. Application Layers

```mermaid
flowchart TD
    UI["Presentation Layer<br/>src/app, src/components"] --> APP["Application Layer<br/>src/modules/*/services & actions"]
    UI --> API["Route Handlers<br/>src/app/api/** (thin wrappers)"]
    API --> APP
    APP --> DOM["Domain Layer<br/>src/modules/*/schemas, types, rules"]
    APP --> INFRA["Infrastructure Layer<br/>src/lib/prisma, logging, errors, future R2/Telegram"]
    INFRA --> DB[(PostgreSQL)]
```

| Layer          | Location                                      | Responsibilities                                                                 |
| -------------- | --------------------------------------------- | -------------------------------------------------------------------------------- |
| Presentation   | `src/app/**`, `src/components/**`             | Server/Client pages, layouts, forms, UI states, thin Route Handlers              |
| Application    | `src/modules/*/services`, `actions`           | Use-case orchestration, authorization checks, transaction boundaries             |
| Domain         | `src/modules/*/schemas`, `types`, `constants` | Business rules, Zod schemas, domain types                                        |
| Infrastructure | `src/lib/**`, `src/modules/*/repositories`    | Prisma Client, DB queries, logging, error mapping, future R2 & Telegram adapters |

## 3. Module Boundaries & Enforced Rules

Every module exposes its public API exclusively through `src/modules/<module>/index.ts`.

Recommended internal structure for future business modules:

```text
src/modules/<module>/
  ├── components/
  ├── actions/
  ├── services/
  ├── repositories/
  ├── schemas/
  ├── types/
  ├── constants/
  └── index.ts
```

ESLint enforces two structural rules automatically (`eslint.config.mjs`):

1. **No deep imports across modules:** importing `@/modules/<module>/*` is an error; callers must import from `@/modules/<module>`.
2. **No Prisma in the presentation layer:** `src/app/**` and `src/components/**` cannot import `@/lib/prisma` or `@/generated/prisma`.

## 4. Server vs. Client Responsibilities

- **Server Components by default.** Only add `"use client"` for interactive browser state or error boundaries (`error.tsx`, `global-error.tsx`).
- Server-only infrastructure (`src/config/env.server.ts`, `src/lib/prisma/client.ts`) imports `"server-only"` so accidental client imports fail at build time.
- Only `NEXT_PUBLIC_*` variables are exposed via `src/config/env.client.ts`.

## 5. Database Access Strategy

- All database access flows through the centralized Prisma Client singleton in `src/lib/prisma/client.ts` using `@prisma/adapter-pg` and `pg.Pool`.
- Designed for **Vercel / serverless**: runtime uses pooled `DATABASE_URL` with conservative per-isolate pool sizing; migrations use `DIRECT_URL` (falling back to `DATABASE_URL`).
- Business logic uses module repositories/services rather than calling Prisma from UI or Route Handlers directly.

## 6. API & Server Action Conventions

- Prefer **Server Actions** (`ActionResult<T>`) for internal UI mutations in future phases.
- Use **Next.js Route Handlers** (`src/app/api/**`) for external integrations (webhooks, health checks, public/REST endpoints).
- Route Handlers wrap logic with `withRouteHandler()` (`src/lib/http/route-handler.ts`), which attaches `x-request-id`, creates a child logger, normalizes errors, and returns a consistent JSON envelope:
  - Success: `{ "success": true, "data": ..., "meta"?: ... }`
  - Error: `{ "success": false, "error": { "code": "...", "message": "...", "details"?: ..., "requestId": "..." } }`
- Query helpers (`src/lib/validation/query.ts`) standardize pagination (`page`, `pageSize <= 100`), allow-listed sorting (`field:asc|desc`), and Zod parameter validation.
- Authentication and authorization guards will be composed into `withRouteHandler` and Server Action wrappers in the Auth phase.

## 7. Error Handling & Logging

- Typed `AppError` hierarchy (`ValidationError` 422, `AuthenticationError` 401, `AuthorizationError` 403, `NotFoundError` 404, `ConflictError` 409, `DatabaseError` 503, `ExternalServiceError` 502, `InternalError` 500).
- `normalizeError()` maps `ZodError`, Prisma error codes (`P2002`, `P2025`, `P1001`, etc.), and unknown errors into safe `AppError` instances.
- 5xx errors log technical details server-side with automatic redaction (`src/lib/logging/redact.ts`) and return generic messages with `requestId` to clients.

## 8. Design System & Internationalization Readiness

- **Provisional design tokens** live in `src/styles/tokens.css` and are exposed via Tailwind v4 `@theme`. No final brand palette is invented in Phase 1.
- **Provisional fonts** (`Geist` + `Noto Sans Arabic`) are centralized in `src/styles/fonts.ts` so Phase 2 can replace typography in one file.
- **i18n readiness** lives in `src/i18n/` (`en`/`ar`, `ltr`/`rtl`, `Intl` formatters, JSON message catalogs). Components use logical CSS utilities (`ms-*`, `pe-*`) to remain RTL-safe.

## 9. Future Module Roadmap & Deferred Scope

Planned future modules (not implemented in Phase 1):

1. Authentication & Access Control
2. User & Member Management
3. Committee Management
4. Recruitment Management
5. Points Management
6. Ranks & Achievements
7. Tasks Management
8. Events Management
9. Attendance Management
10. Competitions Management
11. Telegram Integration
12. CMS & Public Content Management
13. Reports & Analytics
14. Administrative Settings

**Explicitly deferred modules:** Projects Management and Learning Management System (LMS) remain outside current scope.

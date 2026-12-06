# ADR-0005: Zod Startup Environment Validation & Standardized Error/API Envelope

## Context

Misconfigured environment variables and inconsistent error responses cause difficult production incidents and risk leaking sensitive internal details (DB URLs, stack traces).

## Selected Approach

- Validate Phase 1 required server environment variables with Zod (`src/config/env.schema.ts`), invoked at Node.js server startup via `src/instrumentation.ts`.
- Centralize domain/infrastructure errors in `src/lib/errors/` (`AppError` hierarchy + `normalizeError()` for Zod and Prisma errors).
- Wrap API Route Handlers with `withRouteHandler()` returning `{ success: true, data, meta? }` or `{ success: false, error: { code, message, details?, requestId } }`.

## Alternatives Considered

- Reading `process.env` ad hoc across modules.
- Letting Next.js default error handlers format API responses.

## Reason

Fail-fast startup validation catches missing config immediately without printing secret values. A single error normalization path guarantees consistent HTTP status codes and zero stack-trace leakage.

## Consequences

- Future modules must throw typed `AppError` subclasses and wrap Route Handlers with `withRouteHandler()`.
- Startup skips eager DB env validation during `next build` static analysis (`NEXT_PHASE === "phase-production-build"`).

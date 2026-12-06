# Security Foundation & Assumptions

> [!IMPORTANT]
> Phase 1 establishes **foundational security hygiene only**. The platform is **not** production-secured for end users until Authentication, Authorization (RBAC), Rate Limiting, CSRF/Session protection, and Audit Logging are implemented in their dedicated phases.

## 1. Implemented in Phase 1

- **Server/Client Secret Isolation:** Server-only modules (`env.server.ts`, `prisma/client.ts`) import `"server-only"`. Only `NEXT_PUBLIC_APP_URL` is exposed to client bundles.
- **Environment Validation:** `src/instrumentation.ts` validates required server env vars at startup without ever printing secret values.
- **Safe Error Responses:** `src/lib/http/response.ts` suppresses internal error messages and stack traces for 5xx errors and returns an opaque `requestId`.
- **Log Redaction:** `src/lib/logging/redact.ts` recursively scrubs passwords, tokens, authorization headers, cookies, and PostgreSQL connection-string credentials.
- **Baseline HTTP Security Headers (`next.config.ts`):**
  - `X-Content-Type-Options: nosniff`
  - `X-Frame-Options: DENY`
  - `Referrer-Policy: strict-origin-when-cross-origin`
  - `Permissions-Policy: camera=(), microphone=(), geolocation=(), browsing-topics=()`
  - `Content-Security-Policy: frame-ancestors 'none'; base-uri 'self'; object-src 'none'; form-action 'self'`
  - `Strict-Transport-Security` (production only)
  - `poweredByHeader: false`
- **Parameterized DB Access:** All database operations use Prisma Client (`$queryRaw` tagged templates or typed queries).
- **Supply Chain Controls:** Single lockfile (`pnpm-lock.yaml`), explicit `allowBuilds` allow-list in `pnpm-workspace.yaml`, minimal dependency surface.

## 2. Responsibilities & Not Yet Covered (Future Phases)

| Area                                              | Status                  | Target Phase             |
| ------------------------------------------------- | ----------------------- | ------------------------ |
| User authentication, password hashing, sessions   | Not implemented         | Auth & Identity Phase    |
| Server-side RBAC & committee-scoped authorization | Not implemented         | RBAC Phase               |
| Nonce-based strict `script-src` CSP               | Deferred (see ADR-0007) | Auth / Hardening Phase   |
| Rate limiting (login & public endpoints)          | Not implemented         | Auth / Recruitment Phase |
| Telegram webhook secret verification              | Not implemented         | Telegram Phase           |
| Private R2 signed URLs & upload validation        | Not implemented         | Media & Storage Phase    |
| Append-only audit logging                         | Not implemented         | Audit Phase              |

## 3. Ongoing Developer Responsibilities

1. Validate all external inputs (body, query, params, Server Action args) with Zod on the server.
2. Never trust client-supplied user IDs, roles, or committee IDs; resolve identity and permissions server-side.
3. Never commit `.env` files or paste credentials into logs, issues, or error messages.
4. Run `pnpm audit` regularly and review dependency updates before merging.

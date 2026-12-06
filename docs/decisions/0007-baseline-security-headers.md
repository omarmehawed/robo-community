# ADR-0007: Baseline Security Headers in `next.config.ts` (Nonce CSP Deferred)

## Context

The application needs strong baseline HTTP security headers immediately, while preserving Next.js static optimization where possible.

## Selected Approach

Configure `X-Content-Type-Options`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`, `Strict-Transport-Security` (production only), `poweredByHeader: false`, and a baseline `Content-Security-Policy` (`frame-ancestors 'none'; base-uri 'self'; object-src 'none'; form-action 'self'`) in `next.config.ts`. Defer per-request nonce `script-src` CSP to the Authentication/Hardening phase.

## Alternatives Considered

- Adding a per-request nonce CSP in `src/proxy.ts` immediately.

## Reason

Nonce-based `script-src` CSP forces dynamic rendering across all routes and requires careful coordination with third-party scripts and auth flows introduced in later phases.

## Consequences

- Clickjacking, MIME sniffing, and frame embedding are blocked from day one.
- Full strict `script-src` / `connect-src` CSP must be completed during the Auth/Hardening phase (tracked in `docs/architecture/security.md`).

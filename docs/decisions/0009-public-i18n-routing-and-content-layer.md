# ADR-0009: Bilingual `[locale]` Multiple Root Layouts & CMS-Ready Content Facade

## Context

Phase 3 requires 18 bilingual (`en`/`ar`) public routes with server-rendered `<html lang dir>`, fast static prerendering, exact path-preserving language switching, and future Phase 13 CMS compatibility without adding a CMS database prematurely.

## Selected Approach

- Use Multiple Root Layouts: `src/app/[locale]/layout.tsx` (with `generateStaticParams` for `en` and `ar`, setting `<html lang dir>` statically) and `src/app/(internal)/layout.tsx` (for the dev-only `/design-system` showcase).
- Route root `/` → `/en` via `307 Temporary Redirect` in `src/proxy.ts` and rewrite unknown non-locale paths with a true HTTP `404` status.
- Place all public content behind `src/content/public/repository.ts` with empty production arrays for unapproved collections and a production-hardened non-prod fixture flag (`PUBLIC_TEST_FIXTURES=1`).

## Alternatives Considered

- Single root layout reading `headers()` (forces all public pages to dynamic SSR).
- Adding a full CMS database in Phase 3 (explicitly out of scope until Phase 13).

## Reason

Preserves static prerendering (`○`/`●`) across public pages, guarantees accurate `<html lang dir>` without hydration mismatches, and isolates presentation components from the content storage mechanism.

## Consequences

- Every public route lives under `src/app/[locale]/`.
- Phase 13 CMS swaps only the implementation inside `src/content/public/repository.ts`.

# ADR-0006: In-House Structured Logger, i18n Readiness, and Provisional Fonts

## Context

Phase 1 requires structured logging with redaction, Arabic/English + RTL/LTR readiness, and temporary typography without prematurely installing heavy frameworks or inventing final brand visuals.

## Selected Approach

- **Logging (`src/lib/logging/`):** Lightweight zero-dependency structured logger with `debug/info/warn/error/fatal`, JSON output in production, recursive secret/connection-string redaction, and a `LogSink` abstraction for future monitoring integrations.
- **i18n (`src/i18n/`):** Locale config (`en`, `ar`), `getTextDirection()`, `Intl` date/number formatters, and typed JSON message catalogs (`en.json`, `ar.json`). Full URL/cookie locale routing and language switcher are deferred to the dedicated i18n/CMS phase.
- **Fonts (`src/styles/fonts.ts`):** Provisional `Geist` (Latin) + `Noto Sans Arabic` (Arabic) exposed via CSS variables (`--font-latin`, `--font-arabic`) and mapped to `--font-sans` in `src/styles/tokens.css`.

## Alternatives Considered

- Installing `pino` + `pino-pretty` and `next-intl` in Phase 1.

## Reason

Keeps Phase 1 dependency surface minimal while meeting every functional requirement and allowing drop-in replacement in later phases without touching individual components.

## Consequences

- Phase 2 can replace brand fonts and colors in `src/styles/fonts.ts` and `src/styles/tokens.css` centrally.
- Adding a log sink (e.g. Sentry/Datadog) later only requires implementing `LogSink`.

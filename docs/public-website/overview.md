# ROBO Ecosystem — Public Website Overview (Phase 3)

## 1. Architecture & Route Structure

The public website implements all **18 localized routes** under `src/app/[locale]/` for `en` (LTR, default) and `ar` (RTL):

| #   | Page                 | Route                           |
| --- | -------------------- | ------------------------------- |
| 1   | Home                 | `/[locale]`                     |
| 2   | About                | `/[locale]/about`               |
| 3   | Committees           | `/[locale]/committees`          |
| 4   | Committee Details    | `/[locale]/committees/[slug]`   |
| 5   | Activities           | `/[locale]/activities`          |
| 6   | Events               | `/[locale]/events`              |
| 7   | Event Details        | `/[locale]/events/[slug]`       |
| 8   | Competitions         | `/[locale]/competitions`        |
| 9   | Competition Details  | `/[locale]/competitions/[slug]` |
| 10  | Achievements         | `/[locale]/achievements`        |
| 11  | Leadership           | `/[locale]/leadership`          |
| 12  | Partners             | `/[locale]/partners`            |
| 13  | Join ROBO            | `/[locale]/join`                |
| 14  | Contact              | `/[locale]/contact`             |
| 15  | Privacy Policy       | `/[locale]/privacy`             |
| 16  | Terms of Use         | `/[locale]/terms`               |
| 17  | Projects Coming Soon | `/[locale]/projects`            |
| 18  | Learning Coming Soon | `/[locale]/learning`            |

## 2. Language Routing & RTL/LTR

- Root `/` redirects predictably to `/en` with a `307 Temporary Redirect` (`src/proxy.ts`).
- `src/app/[locale]/layout.tsx` sets `<html lang={locale} dir={getTextDirection(locale)}>` statically on the server and wraps children in Radix `Direction.Provider`.
- `LanguageSwitcher` (`src/components/public/language-switcher.tsx`) preserves the exact equivalent path and query parameters (`/en/committees/core-tech` ↔ `/ar/committees/core-tech`, `/en/events?filter=upcoming` ↔ `/ar/events?filter=upcoming`).
- If a future translated record does not exist in the target locale, `buildLocalizedPath()` supports falling back to the parent collection route (`/ar/events`) rather than resetting to the homepage or generating a broken URL.

## 3. Navigation & Rendering Strategy

- **Server Components by default** across all 18 routes; Client Components are limited strictly to interactive controls (`PublicHeader` mobile drawer, `LanguageSwitcher`, `CommitteesExplorer` filter, `ShareButton`, `ContactForm`).
- Desktop Header displays the provisional `BrandWordmark`, 8 primary destinations, `LanguageSwitcher`, and `Join ROBO` CTA — no login link (Authentication belongs to Phase 4).
- Mobile Header opens a direction-aware `Drawer` that closes automatically after navigation or on `Escape`.
- `/design-system` remains development-only and returns HTTP `404` in production.

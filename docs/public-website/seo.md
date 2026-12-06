# Public Website SEO & Metadata Strategy

## 1. Localized Metadata (`src/lib/seo/metadata.ts`)

Every public page exports `generateMetadata` using `buildPublicMetadata()`:

- Unique localized `title` and `description` per route and locale.
- Canonical URL (`${APP_URL}/${locale}${path}`).
- `alternates.languages` (`en`, `ar`, and `x-default` → `/en/...`).
- Open Graph (`locale`, `alternateLocale`, `url`, `siteName`, `title`, `description`) and Twitter summary metadata.

## 2. Sitemap & Robots

- **`src/app/sitemap.ts`:** Lists all valid localized public routes, all 7 committee detail routes, and published events/competitions with language alternates. Explicitly excludes `/design-system`, `/api/*`, and unpublished draft records.
- **`src/app/robots.ts`:** Allows crawling of public routes, disallows `/api/` and `/design-system`, and advertises `${APP_URL}/sitemap.xml`.

## 3. Structured Data (JSON-LD)

Rendered with XSS-safe `<` escaping (`src/components/public/json-ld.tsx`):

- `Organization` & `WebSite` in `src/app/[locale]/layout.tsx` (verified fields only — no invented address, phone, or founding date).
- `BreadcrumbList` on dynamic detail routes.
- `Event` schema on published Event detail pages.

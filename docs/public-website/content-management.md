# Public Content Management & Future CMS Compatibility

## 1. Current Typed Content Architecture (`src/content/public/`)

Until the full CMS is implemented in Phase 13, public website content is managed through strongly typed TypeScript modules behind a clean data-access facade:

- `src/content/public/types.ts` — Shared interfaces (`CommitteeRecord`, `PublicEventRecord`, `PublicCompetitionRecord`, `PublicAchievementRecord`, `PublicLeaderRecord`, `PublicPartnerRecord`, `RecruitmentPublicConfig`, `ContactChannelsConfig`).
- `src/content/public/committees.ts` — The 7 official ROBO committees (`hr`, `pr`, `sm`, `core-tech`, `pi`, `it`, `oc`).
- `src/content/public/collections.ts` — Approved public Events, Competitions, Achievements, Leadership, Partners, Recruitment status, and Contact channels (**empty by default in production** — zero fictional records).
- `src/content/public/copy.en.ts` & `copy.ar.ts` — Centralized bilingual UI & editorial copy.
- `src/content/public/repository.ts` — Data-access facade consumed by all pages.
- `src/content/public/fixtures.dev.ts` — Isolated non-production test fixtures, enabled **only** when `NODE_ENV !== "production" && PUBLIC_TEST_FIXTURES === "1"`.

## 2. How to Update Content Today

- **Committee descriptions:** Edit `src/content/public/committees.ts` (`en` and `ar`).
- **Publish an event:** Add a `PublicEventRecord` with `published: true` to `PUBLIC_EVENTS` in `collections.ts`. Records with `published: false` are automatically excluded from listings, sitemap, and detail routes (returning HTTP `404`).
- **Publish a competition / achievement / partner:** Add the approved record to `PUBLIC_COMPETITIONS`, `PUBLIC_ACHIEVEMENTS`, or `PUBLIC_PARTNERS` in `collections.ts`.
- **Update approved leadership:** Add Board Head, Board Vice Head, Committee Head, or Committee Vice Head entries with `approvedForPublic: true` to `PUBLIC_LEADERSHIP`. Never add ordinary members or private profile data.
- **Update recruitment availability:** Update `RECRUITMENT_CONFIG.status` (`not_announced | announced | open | closed`) and localized note in `collections.ts`.

## 3. Replacing with Phase 13 CMS

Page components never import `collections.ts` directly — they call `repository.ts` getters (`getPublishedEvents`, `getCommitteeBySlug`, etc.). In Phase 13, replacing the static arrays inside `repository.ts` with Prisma CMS queries requires zero structural changes to page layouts or UI cards.

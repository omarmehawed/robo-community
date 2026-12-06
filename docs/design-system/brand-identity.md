# ROBO Ecosystem — Brand Identity Proposal & Asset Audit

> **Approval Status:** **AWAITING OWNER APPROVAL.**
> The application currently runs on **neutral provisional design tokens** (`src/styles/tokens.css`). None of the three proposed color directions below has been applied globally. Compare all three interactively in `/design-system` during local development (`pnpm dev`).

---

## 1. Brand Context

- **Brand Name:** ROBO
- **Platform Name:** ROBO Ecosystem
- **Proposed Tagline (provisional):** _Learn. Build. Innovate. Compete._
- **Personality:** Technological, innovative, engineering-oriented, modern, professional, confident, organized, practical, student-driven, future-focused.
- **Avoids:** Generic school portals, childish robotics clubs, gaming-community neon overload, or heavily decorative marketing sites.

---

## 2. Existing Brand Asset Audit

### Available Assets

| Asset                       | Path                                       | Format & Specs                         | Status                                                             |
| --------------------------- | ------------------------------------------ | -------------------------------------- | ------------------------------------------------------------------ |
| Supplied ROBO wordmark logo | `public/images/brand/robo-logo.jpg`        | JPEG, 1024×1024, RGB, white background | **Supplied by owner — pending final brand approval**               |
| Provisional UI wordmark     | `src/components/shared/brand-wordmark.tsx` | Clean text-based `ROBO` wordmark       | **Provisional** (used in UI until vector/transparent assets exist) |

### Visual Observations from Supplied Logo

- Bold deep-navy letterforms (`#0B1F3A` range) provide strong engineering weight.
- Electric cyan / sky-blue gradient highlights (`#00D4FF` → `#0077D6`) give robotics energy, though bright cyan cannot be used directly for small text on white backgrounds under WCAG 2.2 AA.
- Stylized white/silver 3D robot heads form the two `O` characters.

### Missing Assets (Required Before Public Launch)

- [ ] Official vector logo (`SVG`)
- [ ] Transparent-background `PNG` (high-res)
- [ ] Monochrome / single-color mark (for documents, certificates, watermarks)
- [ ] Dark-background logo variant
- [ ] Square icon / favicon set (`32×32`, `180×180`, `512×512`)
- [ ] OpenGraph / social preview card image

---

## 3. Three Proposed Color Directions (WCAG 2.2 AA Oriented)

### Direction A — Precision Circuit _(Logo-Native)_

- **Concept:** Deep Robotics Navy (`#0B1F3A`) paired with AA-verified Electric Signal Blue (`#0369A1`) on crisp cool surfaces (`#F8FAFC` / `#FFFFFF`).
- **How it communicates ROBO:** Directly translates the supplied ROBO logo's navy-and-cyan DNA into a high-trust engineering interface.
- **Contrast notes:** Primary `#0B1F3A` on `#F8FAFC` > 15:1; Accent `#0369A1` with white text ≈ 5.9:1 (AA+); Muted text `#3F5574` on `#FFFFFF` ≈ 7.4:1.
- **Strengths:** Strongest continuity with the logo; authoritative for both public pages and dense operations.
- **Weaknesses:** Cool blue dominance requires clear semantic separation from informational alerts; bright logo cyan (`#00D4FF`) must remain decorative/dark-only.

| Token                          | Role           | HEX       | RGB             |
| ------------------------------ | -------------- | --------- | --------------- |
| `--color-primary`              | Primary        | `#0B1F3A` | `11, 31, 58`    |
| `--color-secondary`            | Secondary      | `#E0F2FE` | `224, 242, 254` |
| `--color-accent`               | Accent         | `#0369A1` | `3, 105, 161`   |
| `--color-background`           | Primary BG     | `#F8FAFC` | `248, 250, 252` |
| `--color-background-secondary` | Secondary BG   | `#EEF4FB` | `238, 244, 251` |
| `--color-surface`              | Surface        | `#FFFFFF` | `255, 255, 255` |
| `--color-surface-elevated`     | Elevated       | `#FFFFFF` | `255, 255, 255` |
| `--color-foreground`           | Primary Text   | `#091529` | `9, 21, 41`     |
| `--color-foreground-secondary` | Secondary Text | `#2B4162` | `43, 65, 98`    |
| `--color-muted-foreground`     | Muted Text     | `#3F5574` | `63, 85, 116`   |
| `--color-border`               | Border         | `#C5D6EA` | `197, 214, 234` |
| `--color-success`              | Success        | `#15803D` | `21, 128, 61`   |
| `--color-warning`              | Warning        | `#B45309` | `180, 83, 9`    |
| `--color-danger`               | Error          | `#BE123C` | `190, 18, 60`   |
| `--color-info`                 | Info           | `#0369A1` | `3, 105, 161`   |

---

### Direction B — Lab Graphite & Signal Teal _(Hardware Engineering Studio)_

- **Concept:** Neutral Carbon Slate (`#111827`) with Signal Teal (`#0F766E`) accents on studio-neutral surfaces (`#FAFAFA` / `#FFFFFF`).
- **How it communicates ROBO:** Evokes clean-room hardware benches, oscilloscopes, and modern developer tooling where student projects and data stand out.
- **Contrast notes:** Primary `#111827` on `#FAFAFA` > 16:1; Accent `#0F766E` with white text ≈ 5.4:1 (AA+); Muted text `#4B5563` on `#FFFFFF` ≈ 7.5:1.
- **Strengths:** Maximum visual neutrality for hardware photography and charts; clear separation between brand teal and semantic info blue.
- **Weaknesses:** Less directly tied to the electric blue in the supplied logo; quieter on public marketing pages unless paired with strong photography.

| Token                          | Role           | HEX       | RGB             |
| ------------------------------ | -------------- | --------- | --------------- |
| `--color-primary`              | Primary        | `#111827` | `17, 24, 39`    |
| `--color-secondary`            | Secondary      | `#CCFBF1` | `204, 251, 241` |
| `--color-accent`               | Accent         | `#0F766E` | `15, 118, 110`  |
| `--color-background`           | Primary BG     | `#FAFAFA` | `250, 250, 250` |
| `--color-background-secondary` | Secondary BG   | `#F2F4F5` | `242, 244, 245` |
| `--color-surface`              | Surface        | `#FFFFFF` | `255, 255, 255` |
| `--color-surface-elevated`     | Elevated       | `#FFFFFF` | `255, 255, 255` |
| `--color-foreground`           | Primary Text   | `#111827` | `17, 24, 39`    |
| `--color-foreground-secondary` | Secondary Text | `#374151` | `55, 65, 81`    |
| `--color-muted-foreground`     | Muted Text     | `#4B5563` | `75, 85, 99`    |
| `--color-border`               | Border         | `#D1D5DB` | `209, 213, 219` |
| `--color-success`              | Success        | `#15803D` | `21, 128, 61`   |
| `--color-warning`              | Warning        | `#B45309` | `180, 83, 9`    |
| `--color-danger`               | Error          | `#B91C1C` | `185, 28, 28`   |
| `--color-info`                 | Info           | `#1D4ED8` | `29, 78, 216`   |

---

### Direction C — Cobalt Blueprint & Amber Lab _(Industrial Robotics & Competitions)_

- **Concept:** Engineering Blueprint Cobalt (`#1D4ED8`) paired with Deep Ink (`#0F172A`) and Hardware Amber (`#B45309`) highlights.
- **How it communicates ROBO:** Combines technical blueprint precision with the high-energy feel of robotics competitions and hardware prototyping.
- **Contrast notes:** Primary `#1D4ED8` with white text ≈ 6.7:1 (AA+); Accent `#B45309` with white text ≈ 5.0:1 (AA).
- **Strengths:** Energetic CTAs for recruitment and competitions; distinct warm/cool contrast.
- **Weaknesses:** Amber accent must be used sparingly so it is not confused with warning banners.

| Token                          | Role           | HEX       | RGB             |
| ------------------------------ | -------------- | --------- | --------------- |
| `--color-primary`              | Primary        | `#1D4ED8` | `29, 78, 216`   |
| `--color-secondary`            | Secondary      | `#E2E8F0` | `226, 232, 240` |
| `--color-accent`               | Accent         | `#B45309` | `180, 83, 9`    |
| `--color-background`           | Primary BG     | `#F8FAFC` | `248, 250, 252` |
| `--color-background-secondary` | Secondary BG   | `#EFF4FF` | `239, 244, 255` |
| `--color-surface`              | Surface        | `#FFFFFF` | `255, 255, 255` |
| `--color-surface-elevated`     | Elevated       | `#FFFFFF` | `255, 255, 255` |
| `--color-foreground`           | Primary Text   | `#0F172A` | `15, 23, 42`    |
| `--color-foreground-secondary` | Secondary Text | `#334155` | `51, 65, 85`    |
| `--color-muted-foreground`     | Muted Text     | `#475569` | `71, 85, 105`   |
| `--color-border`               | Border         | `#CBD5E1` | `203, 213, 225` |
| `--color-success`              | Success        | `#15803D` | `21, 128, 61`   |
| `--color-warning`              | Warning        | `#B45309` | `180, 83, 9`    |
| `--color-danger`               | Error          | `#B91C1C` | `185, 28, 28`   |
| `--color-info`                 | Info           | `#0369A1` | `3, 105, 161`   |

---

## 4. Typography Proposal (Provisional)

- **Latin:** `Geist` (`--font-latin`)
- **Arabic:** `Noto Sans Arabic` (`--font-arabic`)
- **Technical / Monospace:** `Geist Mono` (`--font-tech-mono`)
- Loaded centrally in `src/styles/fonts.ts`. Can be replaced in one file once final brand typography is approved.

## 5. Unresolved Identity Decisions

1. **Color Direction Selection:** Approve Direction A, Direction B, Direction C, or request adjustments.
2. **Official Logo Files:** Provide SVG and transparent PNG logo variants (plus dark/monochrome marks) before replacing `BrandWordmark` in public navigation.
3. **Dark Theme:** Explicitly deferred in Phase 2; token architecture is ready if approved later.

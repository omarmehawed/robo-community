# ROBO Ecosystem — Design System Overview

## 1. Design Philosophy & Status

The ROBO Design System establishes a single, token-driven visual language shared across every future public, authentication, and dashboard module.

| Decision                                                             | Status                | Location                                               |
| -------------------------------------------------------------------- | --------------------- | ------------------------------------------------------ |
| Token-driven CSS variable architecture + Tailwind v4 `@theme`        | **Implemented**       | `src/styles/tokens.css`, `src/styles/themes.css`       |
| Neutral provisional light palette (global)                           | **Provisional**       | `src/styles/tokens.css`                                |
| Three proposed color directions (showcase preview only)              | **Awaiting Approval** | `src/styles/themes.css`, `src/config/design-system.ts` |
| Provisional typography (`Geist` + `Noto Sans Arabic` + `Geist Mono`) | **Provisional**       | `src/styles/fonts.ts`                                  |
| Reusable UI, Layout, and Shared component library                    | **Implemented**       | `src/components/{ui,layouts,shared}/`                  |
| Dark theme                                                           | **Deferred**          | Architecture ready via semantic tokens                 |

---

## 2. Design Tokens Architecture

All visual properties are centralized in `src/styles/tokens.css` and consumed via Tailwind v4 semantic utilities (`bg-surface`, `text-foreground`, `border-border-subtle`, `shadow-card`, `rounded-md`):

- **Colors:** Background, surface, elevated surface, primary/secondary/accent + foreground pairs, muted, borders, ring, and semantic status tokens (`success`, `warning`, `danger`, `info` with subtle/border pairs).
- **Spacing:** `--space-tight` (4px), `--space-small` (8px), `--space-medium` (16px), `--space-large` (24px), `--space-section` (48px), `--space-page` (64px).
- **Radius:** `sm` (4px), `md` (8px), `lg` (12px), `xl` (16px), `full` (9999px).
- **Shadows:** `none`, `subtle`, `card`, `elevated`, `modal`.
- **Motion:** `fast` (120ms), `standard` (200ms), `slow` (320ms) with global `@media (prefers-reduced-motion: reduce)` override in `src/app/globals.css`.
- **Z-Index:** `base` (0), `sticky` (10), `dropdown` (20), `tooltip` (30), `drawer` (40), `modal` (50), `toast` (60).

Components must **never** hardcode raw brand hex colors.

---

## 3. Typography & Arabic/English Rules

Fourteen semantic typography classes (`.type-display-lg` through `.type-mono`) are defined in `src/app/globals.css`:

- Responsive heading scales use `clamp()` for smooth adaptation between mobile and desktop.
- Under `[dir="rtl"]`, Latin `letter-spacing` and `text-transform: uppercase` are automatically reset to `0` / `none` so connected Arabic glyphs are never broken, and line-heights expand (`1.38` for headings, `1.8` for body copy).
- Mixed Arabic + English technical strings (e.g., `STM32F4`, `ROS 2`, URLs, member codes) wrap inline LTR technical tokens with `dir="ltr"` where needed.

---

## 4. Layout, Grid & Responsive Breakpoints

Centralized breakpoints (`src/config/design-system.ts`):

- `xs`: 375px (small mobile) · `sm`: 640px (mobile) · `md`: 768px (tablet) · `lg`: 1024px (laptop) · `xl`: 1280px (desktop) · `2xl`: 1536px (large desktop).

Containers (`src/components/layouts/container.tsx`):

- `full`, `page` (`max-w-6xl`), `dashboard` (`max-w-7xl`), `narrow` (`max-w-3xl`), `reading` (`max-w-2xl`).

Page layout primitives (`src/components/layouts/page-shell.tsx`):

- Reusable structural shells for `public`, `auth`, `dashboard`, `management`, `detail`, and `settings` pages without implementing business pages prematurely.

---

## 5. RTL / LTR Standards

- All components use logical CSS utilities (`ms-*`, `me-*`, `ps-*`, `pe-*`, `start-*`, `end-*`, `text-start`, `text-end`).
- Directional icons (chevrons, arrows) apply `rtl:rotate-180`.
- Radix UI overlays, tabs, selects, and popovers respect `<Direction.Provider dir={dir}>`.

---

## 6. Accessibility Standards (WCAG 2.2 AA)

- Semantic HTML elements (`<button>`, `<nav>`, `<main>`, `<th scope="col">`, `<ol>`).
- Visible `:focus-visible` ring (`2px solid var(--color-ring)`) globally.
- Keyboard navigation and focus trapping via `radix-ui` primitives.
- Status badges and alerts pair color with icons and text — never color alone.
- Reduced-motion media query enforced globally.

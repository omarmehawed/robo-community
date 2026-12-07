# ROBO Ecosystem — Official Brand Identity & Color System

> **Color Palette Status:** **APPROVED & ACTIVE GLOBALLY.**
> The official six-color ROBO brand palette is implemented centrally in `src/styles/tokens.css` and applied across all UI components and public pages.

---

## 1. Official Approved ROBO Color Palette

| Color Name         | Hex Code  | RGB             | CSS Token                   | Primary Usage                                                                        |
| ------------------ | --------- | --------------- | --------------------------- | ------------------------------------------------------------------------------------ |
| **Deep Navy**      | `#09264A` | `9, 38, 74`     | `--color-brand-primary`     | Primary brand color, headings, navigation, dark hero & footer surfaces, primary text |
| **ROBO Cyan**      | `#08BFE5` | `8, 191, 229`   | `--color-brand-accent`      | Primary accent, primary CTA buttons, active indicators, highlights, focus rings      |
| **White**          | `#FFFFFF` | `255, 255, 255` | `--color-background`        | Main content backgrounds, cards, form inputs, text on dark surfaces                  |
| **Light Surface**  | `#F3F7FA` | `243, 247, 250` | `--color-surface-secondary` | Alternating sections, secondary backgrounds, subtle surfaces                         |
| **Secondary Navy** | `#173B5D` | `23, 59, 93`    | `--color-brand-secondary`   | Secondary dark surfaces, secondary buttons, footer subdivisions, hover states        |
| **Cyan Tint**      | `#DDF7FC` | `221, 247, 252` | `--color-surface-accent`    | Highlighted cards, soft accent backgrounds, icon badges, subtle emphasis             |

### Supporting UI Tokens (Derived for Borders & WCAG 2.2 AA Contrast)

| Token                               | Hex Code  | Usage                                                                 |
| ----------------------------------- | --------- | --------------------------------------------------------------------- |
| `--color-border`                    | `#DCE6ED` | Card borders & dividers                                               |
| `--color-interactive-primary-hover` | `#079FC1` | Primary CTA hover state (`4.86:1` with Deep Navy text)                |
| `--color-accent-text`               | `#077E9B` | AA-compliant cyan text links & overlines on light surfaces (`4.70:1`) |
| `--color-muted-foreground`          | `#47627D` | Supporting copy on white (`6.34:1`) and Light Surface (`5.89:1`)      |

---

## 2. WCAG 2.2 AA Contrast Verification

| Combination                                                   | Ratio     | Status |
| ------------------------------------------------------------- | --------- | ------ |
| White `#FFFFFF` on Deep Navy `#09264A`                        | `15.13:1` | AAA    |
| White `#FFFFFF` on Secondary Navy `#173B5D`                   | `11.54:1` | AAA    |
| Deep Navy `#09264A` on White `#FFFFFF`                        | `15.13:1` | AAA    |
| Deep Navy `#09264A` on Light Surface `#F3F7FA`                | `14.05:1` | AAA    |
| Deep Navy `#09264A` on Cyan Tint `#DDF7FC`                    | `13.54:1` | AAA    |
| Deep Navy `#09264A` on ROBO Cyan `#08BFE5` (Primary CTA)      | `6.91:1`  | AA+    |
| Deep Navy `#09264A` on Cyan Hover `#079FC1`                   | `4.86:1`  | AA     |
| ROBO Cyan `#08BFE5` on Deep Navy `#09264A` (Footer/Dark Hero) | `6.91:1`  | AA+    |
| ROBO Cyan `#08BFE5` on Secondary Navy `#173B5D`               | `5.27:1`  | AA     |
| Cyan Text `#077E9B` on White `#FFFFFF`                        | `4.70:1`  | AA     |

---

## 3. Logo & Typography Status

- **Supplied Logo Asset:** `public/images/brand/robo-logo.png` (transparent PNG-24; rendered directly on both light and deep navy surfaces).
- **Provisional UI Wordmark:** `BrandWordmark` (`src/components/shared/brand-wordmark.tsx`) styled in Deep Navy / White + ROBO Cyan until SVG and transparent PNG logo files are supplied.
- **Typography (Unchanged):** `Geist` (Latin), `Noto Sans Arabic` (Arabic), `Geist Mono` (Technical).

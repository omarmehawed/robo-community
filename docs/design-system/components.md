# ROBO Ecosystem — UI Component Reference

All reusable components live under `src/components/ui/`, `src/components/layouts/`, and `src/components/shared/`.

---

## 1. Layout Primitives (`src/components/layouts/`)

| Component   | Variants / Props                                                                                                  | Usage                                           |
| ----------- | ----------------------------------------------------------------------------------------------------------------- | ----------------------------------------------- |
| `Container` | `size`: `full \| page \| dashboard \| narrow \| reading`                                                          | Horizontal alignment & max-width framing        |
| `Grid`      | `cols`: `1 \| 2 \| 3 \| 4 \| sidebar-main \| detail-aside`; `gap`: `tight \| small \| medium \| large \| section` | Responsive multi-column layouts                 |
| `Stack`     | `direction`: `vertical \| horizontal`; `gap`, `align`, `justify`                                                  | Consistent flex spacing                         |
| `PageShell` | `variant`: `public \| auth \| dashboard \| management \| detail \| settings`                                      | Page-level structural frames for future modules |

---

## 2. Interactive Controls (`src/components/ui/`)

### `Button` (`button.tsx`)

- **Variants:** `primary`, `secondary`, `outline`, `ghost`, `destructive`, `link`.
- **Sizes:** `sm`, `md`, `lg`, `icon`.
- **States:** Default, hover, focus-visible, active, disabled, `loading` (displays spinner, sets `aria-busy`, and disables button to prevent duplicate submissions).
- **Props:** `leadingIcon`, `trailingIcon`, `fullWidth`, `asChild`, native `<button>` attributes.

### `Input`, `Textarea`, `Label`, `FormField`

- **Input types:** `text`, `email`, `password` (includes accessible show/hide button), `number`, `search` (auto-adds search icon).
- **States:** Default, focus-visible, `error` (`aria-invalid`), `disabled`, `readOnly`, leading/trailing icons.
- **`FormField`:** Connects `<Label required>`, control, help text, and `role="alert"` validation error consistently.

### Selection Controls (`select.tsx`, `combobox.tsx`, `multi-select.tsx`, `checkbox.tsx`, `radio-group.tsx`, `switch.tsx`)

- **`Select`:** Radix Select with keyboard navigation and RTL-aware item indicators.
- **`Combobox`:** Searchable single-select built on Radix Popover.
- **`MultiSelect`:** Multi-select foundation with removable chips and `aria-multiselectable`.
- **`Checkbox`, `RadioGroup`, `Switch`:** Radix primitives with accessible `<label>` wrapping; `Switch` thumb translates in both LTR and RTL.

---

## 3. Surfaces & Overlays

- **`Card` (`card.tsx`):** `standard`, `interactive`, `highlighted`, `flat` + subcomponents (`CardHeader`, `CardTitle`, `CardDescription`, `CardContent`, `CardFooter`) and generic `StatCard`.
- **`Dialog` (`dialog.tsx`):** Modal dialog with Radix focus trap, Escape closing, backdrop blur, scroll management, and mobile-safe sizing (`calc(100vw - 2rem)`).
- **`AlertDialog` (`alert-dialog.tsx`):** Confirmation / destructive action dialog requiring explicit user choice.
- **`Drawer` (`drawer.tsx`):** Direction-aware side drawer (`side="end" | "start"`), anchoring to `inset-inline-end` (right in LTR, left in RTL).

---

## 4. Navigation Primitives

- **`NavLink`:** Active `aria-current="page"` state + icon support.
- **`Breadcrumbs`:** Semantic `<nav><ol>` with `rtl:rotate-180` chevrons.
- **`Tabs`:** Radix Tabs with keyboard arrow navigation in LTR & RTL.
- **`DropdownMenu`:** Radix DropdownMenu with groups, labels, separators, and keyboard nav.
- **`SidebarContainer`, `SidebarGroup`, `SidebarItem`:** Reusable sidebar building blocks (no final ROBO navigation hardcoded).
- **`Pagination`:** Direction-aware Previous/Next controls and active page indicator.
- **`Stepper`:** Multi-step progress indicator (`completed`, `current`, `upcoming`).

---

## 5. Feedback & Data Display

- **`Badge`:** `neutral`, `primary`, `accent`, `success`, `warning`, `danger`, `info` + optional icon.
- **`Alert`:** `info`, `success`, `warning`, `danger` with matching icons and `role="status" | "alert"`.
- **`ToastProvider` / `useToast`:** Accessible `aria-live="polite"` toast queue anchored to `end-4 bottom-4`.
- **`Progress`, `Spinner`, `Skeleton`:** Loading and progress primitives with `role="progressbar"` / `role="status"`.
- **`Table` (`table.tsx`):** `TableContainer` (responsive horizontal scroll), `Table`, `TableHeader`, `TableBody`, `TableRow`, `TableHead` (sortable with `aria-sort`), `TableCell`, `TableEmptyState`, `TableLoadingRows`.

---

## 6. Other UI & Shared Primitives

- **`Avatar`, `Tooltip`, `Separator`, `Accordion`, `Collapsible`, `ScrollArea`** — Radix-backed accessible primitives.
- **`BrandWordmark` (`src/components/shared/brand-wordmark.tsx`):** Provisional text-based ROBO wordmark.
- **`Icon` (`src/components/shared/icon.tsx`):** Standardized Lucide icon wrapper (`xs | sm | md | lg`, `flipInRtl`, accessible `label`).
- **`PageHeader`, `SectionHeader`, `EmptyState`:** Consistent page/section framing and empty-state patterns.

---

## 7. Usage Limitations

- Do **not** add business-specific logic (members, committees, recruitment, points, tasks) inside `src/components/ui/`.
- Do **not** hardcode brand hex values inside components — always reference semantic token utilities.

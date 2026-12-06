# ADR-0008: Unified Radix UI Primitives, Lucide Icons, and CVA Variant Composition

## Context

Phase 2 requires a WCAG 2.2 AA-oriented, RTL-ready component library (dialogs, drawers, selects, tabs, dropdowns, tooltips, accordions, switches) without bloating dependencies or importing an uncustomized template kit.

## Selected Approach

- **`radix-ui` (`1.8.2`):** Single unified package providing accessible primitives and `Direction.Provider` for true LTR/RTL behavior.
- **`lucide-react` (`1.88.0`):** Single consistent stroke-weight icon library.
- **`class-variance-authority` (`0.7.1`) + `clsx` (`2.1.1`) + `tailwind-merge` (`3.7.3`):** Predictable, type-safe component variant APIs and conflict-free Tailwind class merging via `cn()`.

## Alternatives Considered

- Building focus traps, roving tabindex, and ARIA state machines manually from scratch.
- Installing 15+ separate `@radix-ui/react-*` packages.
- Adopting an opinionated third-party component theme (e.g., MUI, Ant Design, Chakra).

## Reason

Unified `radix-ui` eliminates dependency fragmentation while guaranteeing battle-tested keyboard navigation, focus management, and RTL support. Styling remains 100% controlled by ROBO's centralized Tailwind v4 design tokens.

## Consequences

- Every interactive overlay and form primitive inherits WCAG-compliant keyboard and screen-reader behavior.
- Future phases must reuse `src/components/ui/` primitives rather than introducing competing UI or icon libraries.

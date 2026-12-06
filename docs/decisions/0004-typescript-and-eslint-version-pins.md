# ADR-0004: Pin TypeScript 6.0.3 and ESLint 9.39.x for Ecosystem Compatibility

## Context

At Phase 1 setup:

- `typescript@latest` is `7.0.2`, while `eslint-config-next@16.5.0` and `typescript-eslint@8.74.0` declare peer support `<6.1.0`.
- `eslint@latest` is `10.16.0`, while `eslint-plugin-react`, `eslint-plugin-jsx-a11y`, and `eslint-plugin-import` bundled by `eslint-config-next@16.5.0` declare peer support `<=9`.

## Selected Approach

Pin `typescript` to `6.0.3` and `eslint` to `^9.39.0` until `eslint-config-next` and its bundled plugins officially support TypeScript 7 and ESLint 10.

## Alternatives Considered

- Installing TypeScript 7 / ESLint 10 with `--force` or peer overrides.

## Reason

Ignoring peer dependency incompatibilities risks broken lint rules or subtle AST parser crashes. Zero unmet peer dependencies keeps tooling reliable.

## Consequences

- `pnpm peers check` passes cleanly.
- Upgrading to TypeScript 7 and ESLint 10 is a clean future maintenance task once `eslint-config-next` updates its peers.

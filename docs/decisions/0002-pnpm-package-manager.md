# ADR-0002: Standardize on pnpm as the Single Package Manager

## Context

Mixing lockfiles (`package-lock.json`, `pnpm-lock.yaml`, `yarn.lock`) causes inconsistent dependency resolution and broken CI builds.

## Selected Approach

Standardize on `pnpm` (`packageManager: "pnpm@12.26.0"`), commit only `pnpm-lock.yaml`, and explicitly allow-list build scripts (`@prisma/engines`, `esbuild`, `prisma`) in `pnpm-workspace.yaml`.

## Alternatives Considered

- `npm`
- `yarn`

## Reason

`pnpm` enforces strict dependency boundaries (preventing phantom imports), uses content-addressable storage for faster installs, and blocks untrusted dependency build scripts by default.

## Consequences

- Contributors must use `pnpm` (enforced via `packageManager` / Corepack).
- New dependencies requiring native build scripts must be explicitly approved in `pnpm-workspace.yaml`.

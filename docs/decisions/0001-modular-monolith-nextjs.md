# ADR-0001: Modular Monolith Inside Unified Next.js App Router

## Context

ROBO Ecosystem will grow to ~14+ business modules (Auth, Members, Committees, Recruitment, Points, Ranks, Tasks, Events, Attendance, Competitions, Telegram, CMS, Reports, Settings) while remaining maintainable by a student engineering community.

## Selected Approach

A **Modular Monolith** built inside a single Next.js (App Router) TypeScript application with strict ESLint-enforced boundaries: modules expose public APIs via `src/modules/<name>/index.ts`, and the presentation layer cannot import Prisma directly.

## Alternatives Considered

- Separate backend (NestJS/Express/Laravel) + frontend SPA.
- Microservices per business module.

## Reason

Eliminates cross-repo duplication, network serialization overhead, and distributed deployment complexity while preserving strict separation of concerns via module boundaries and layered folders.

## Consequences

- Single deployment pipeline and shared TypeScript types across UI and server.
- Developers must respect module barrel imports and avoid circular dependencies (enforced by ESLint).

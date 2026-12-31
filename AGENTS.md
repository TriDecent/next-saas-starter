# AGENTS.md

Repository guidance and conventions for AI coding agents working on **Identity Hub** (`TriDecent/next-saas-starter`).

## Project Overview & Architecture

- **Stack**: Next.js 16 (App Router, React 19, React Compiler, `cacheComponents`), TypeScript 6 (`strict`), Prisma 7 (`@prisma/adapter-pg`, generated client in `src/generated/prisma`), Better Auth 1.5, CASL (`@casl/ability`), Stripe 20, Arcjet, S3-compatible object storage (Cloudflare R2), Zod 4, `pnpm` 11.
- **Directory boundaries**:
  - `src/app/` — Next.js routes, layouts, and API handlers (`src/app/api/`).
  - `src/features/<domain>/` — Feature-scoped UI, Server Actions, schemas, services (`server/`), and repositories (`repo/`).
  - `src/infrastructure/` — Composition root (`composition/factory.ts`) and execution boundaries (`executors/BaseExecutor.ts`, `executors/AuthenticatedExecutor.ts`).
  - `src/lib/` — Framework/provider clients and configuration (`auth/`, `arcjet/`, `stripe/`, `s3/`, `env/`).
  - `src/shared/` — Reusable UI components, hooks, constants, pagination helpers, and utilities.
  - `src/proxy.ts` — Request proxy handling route guards and redirects for `/admin/*`, `/auth/*`, and `/settings/*`.
  - `src/generated/prisma/` — Gitignored Prisma Client output (generated via `prisma generate`).
- **Core invariants**:
  - Keep business logic inside feature services with explicit interfaces and constructor dependency injection rather than embedding it in route handlers or UI components.
  - Treat authentication and authorization as separate boundaries: enforce server-side permissions with CASL (`AppPolicy`, `defineGlobalAbilityFor`, `defineOrgAbilityFor`) instead of relying on session presence or client UI state.
  - Guard security-sensitive operations with `AuthenticatedExecutor.runWithSudo` and ES256 sudo JWTs (`src/features/auth/authenticate-prior/sudo-mode.ts`).

## Toolchain & Code Style

- **Package manager**: Use `pnpm` (`packageManager: pnpm@11.17.0`).
- **Formatting & linting**:
  - Prettier (`.prettierrc`): `semi: true`, `singleQuote: true`, `jsxSingleQuote: true`, `arrowParens: 'avoid'`, `trailingComma: 'es5'`, `tabWidth: 2`, `endOfLine: 'lf'`.
  - ESLint 10 (`eslint-config-next`) via `pnpm lint`.
  - TypeScript 6 `strict` mode. Run `pnpm exec next typegen` before `pnpm exec tsc --noEmit` so Next.js 16 generates `.next/types` (`PageProps`, `LayoutProps`).
- **Prisma & environment variables**:
  - `prisma.config.ts` reads `DATABASE_URL` during `prisma generate` (also triggered by `pnpm install`'s `postinstall`).
  - Never commit `.env*` files or real credentials. When running `pnpm install` or `prisma generate` without a real database, pass a placeholder inline:
    `DATABASE_URL="postgresql://test:test@localhost:5432/test" pnpm install --frozen-lockfile`
- **Commits**: Follow Conventional Commits (e.g., `feat(scope): ...`, `fix(scope): ...`, `refactor(scope): ...`, `test(scope): ...`, `docs: ...`).

## Testing Standards (Modern Syntax Only)

- **Runner**: Vitest 5+ with Vite 8+ (`vitest.config.mts`, ESM).
- **Modern-only syntax** — do not introduce deprecated or legacy APIs:
  - Configure Vitest with `defineConfig` from `'vitest/config'` in `vitest.config.mts` and Vite 8 native `resolve: { tsconfigPaths: true }`. Do **not** install or use legacy `vite-tsconfig-paths`.
  - Import test APIs explicitly from `'vitest'` (`describe`, `expect`, `it`, `vi`, etc.). Do **not** enable `globals: true`.
  - Rely on Vitest 5 defaults (e.g., `clearMocks` is `true` by default).
  - Keep `vi.mock` and `vi.hoisted` calls at the top level of test files.
  - Always `await` asynchronous assertions (`await expect(...).rejects...`).
  - Avoid removed/deprecated options such as `poolOptions`, `environmentMatchGlobs`, `deps.inline`, or `test.sequential`.
- **File placement & aliases**: Colocate test files beside the code under test as `src/**/*.test.{ts,tsx}` and use `@/` path aliases consistent with source files.
- **Offline & deterministic unit tests**:
  - Mock repository interfaces, `IStorage`, `auth.api`, `stripeClient`, and S3 presigners rather than calling live databases or third-party services.
  - Because `src/lib/env/env.ts` parses `process.env` on import and `sudo-mode.ts` performs top-level `await importJWK(...)`, initialize mock environment variables and generated test ES256 JWK keys inside a Vitest setup file instead of depending on real secrets or `.env` files.
- **Scope discipline**: Do **not** modify production source code inside test-only PRs unless explicitly asked. If a test uncovers a real production bug, report it separately.

## Git & Pull Request Workflow

- Never commit or push directly to `main`.
- Use focused, descriptive branches (`test/<slug>`, `docs/<slug>`, `feat/<slug>`, `fix/<slug>`) and keep Pull Requests small and easy to review.
- For automated/recurring test PRs: maintain **at most 1 open test PR (`test/*`)** at a time. Address review comments on the open PR first, and wait for it to merge before opening the next batch.
- **Pre-PR verification checklist** (once Vitest setup is on `main`):
  1. `pnpm test` — 0 failures, 0 Vitest/Vite warnings
  2. `pnpm exec next typegen && pnpm exec tsc --noEmit` — 0 errors
  3. `pnpm lint` — 0 errors
  4. `pnpm exec prettier --check <changed files>` — passes

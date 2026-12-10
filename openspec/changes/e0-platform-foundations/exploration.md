# Exploration: e0-platform-foundations (E0 — Plataforma y fundaciones / Hito 1)

**Change:** `e0-platform-foundations`
**Epic:** E0 (Hito 1, due 2026-12-08)
**Preflight:** interactive · hybrid (OpenSpec + Engram) · feature-branch-chain · 400-line review budget

## Current State

- Greenfield Next.js 16.5.1 App Router scaffold. `src/app/` has only `layout.tsx`, `page.tsx`, `globals.css`, `favicon.ico`. TS strict, Tailwind 4, pnpm, ESLint 10 (flat config), React 19.
- No backend, DB, ORM, auth or storage dependencies installed. No test runner.
- `next.config.ts` enables three non-default flags that shape E0: `cacheComponents: true`, `partialPrefetching: true`, `reactCompiler: true`.
- Convention source of truth is `AGENTS.md`: root-level `backend/`, vertical slice, MVC when justified, single TypeORM `DataSource` singleton, repositories own persistence, no ORM entities leave the persistence layer (DTOs + mappers), Spanish docs with `.es.md`.
- SDD is initialized (hybrid). `openspec/config.yaml` describes the stack and rules. `.atl/skill-registry.md` exists.
- Source docs: `docs/planificacion-8-semanas.md`, `docs/base-de-datos.md` (schema), `docs/login-autenticacion.md` (auth), `docs/clickup/sistema-sellos-clickup.csv` (task breakdown for E0 = 101–106 + subtasks).
- Git: single `main`, one commit, **no remote configured**. Feature-branch-chain + PRs cannot start until a GitHub remote and tracker branch exist.

## What E0 Must Deliver (from docs)

- S0.1 Infra: Supabase us-east-1, Vercel iad1, Cloudflare R2 (enam) provisioned; staging URL with DB + R2 wired.
- S0.2 Schema + migrations: all tables, enums, indexes from `base-de-datos.md`; TypeORM migrations run clean locally and in Supabase.
- S0.3 Auth: email+password login/logout, cookie session, password recovery; the 3 roles reach their home.
- S0.4 Authz: server guards, route proxy, defensive RLS; each role isolated; an ALLY_POINT never sees another library.
- S0.5 Shell: layout, role-based navigation, base design system, consistent mobile/desktop.
- S0.6 Spike: Next.js + TypeORM + Supabase pooler + R2 signed URL working in the Vercel environment.
- Enabler for Hito 2: full schema + seeded users/library/model/template/fonts/settings so the vertical slice can run on seeded data.

## Version-Specific Findings (critical, this Next.js differs from training data)

1. **`middleware` is now `proxy`** (file `src/proxy.ts`, named export `proxy`). Runtime is **Node.js only** — `edge` is not supported in `proxy`. The auth doc says "middleware.ts updateSession"; it must become `src/proxy.ts`. Ref: `node_modules/next/dist/docs/app/guides/upgrading/version-16.md` (L596–600), `app/getting-started/proxy.md`.
2. **Async Request APIs**: `cookies()`, `headers()`, `params`, `searchParams` are async-only in v16. No sync access.
3. **`cacheComponents: true` changes auth**: reading `cookies()`/`headers()` outside a `<Suspense>` boundary is a build error. Session-derived UI must stream behind `<Suspense>`; session reads belong in `use cache: private` helpers; per-route opt-out via `export const instant = false`. This directly constrains the shell (S0.5) and guards (S0.4). Ref: `app/guides/authentication-with-cache-components.md`.
4. **Proxy is optimistic-only**: read session from cookie for redirects; never do DB/authorization work in proxy. Real checks belong in a Data Access Layer / service layer close to data. Ref: `app/guides/authentication.md`.
5. **`@supabase/ssr`** uses `getAll`/`setAll` cookie accessors (get/set/remove deprecated). Server client must flush cookies in server actions, route handlers and proxy, or sessions randomly drop. The `proxy.ts` must call the Supabase `updateSession` pattern.
6. **RLS/DB reality**: TypeORM connects with a server role, so RLS is defense-in-depth, not the primary gate. Authorization MUST be enforced in services (as the docs already state). This is a correctness requirement, not a nicety.
7. **Supabase pooler**: use transaction-mode pooler for serverless runtime; run migrations over a direct/session connection. `synchronize: false` always.
8. **Turbopack default**; `next lint` removed (repo already uses `eslint` CLI via `pnpm run lint`). `pnpm run build` is the build check.

## Affected Areas (planned, not yet created)

- `src/proxy.ts` — session refresh + route protection (renamed from middleware).
- `src/app/(auth)/login`, `/forgot-password`, `/auth/callback`, `/reset-password` — auth flows.
- `src/app/(admin)`, `(workshop)`, `(orders)`, `(account)` route groups — role homes.
- `src/app/layout.tsx` — shell root; session-dependent nav behind Suspense.
- `backend/shared/infrastructure/database/data-source.ts` — single TypeORM `DataSource`.
- `backend/shared/infrastructure/storage/r2-client.ts` — single `S3Client` + signed URL helper.
- `backend/shared/auth/` — Supabase server/browser clients, `requireAuth`/`requireRole`, DAL.
- `backend/features/<feature>/{entities,repositories,services,types}` — schema + scoping.
- `backend/database/migrations/` — enums, tables, indexes, RLS, cross-schema FK to `auth.users`.
- `backend/database/seeds/` — auth users via service role + profiles + library + model/template/fonts/settings.
- `package.json` — add `@supabase/ssr`, `@supabase/supabase-js`, `typeorm`, `pg`, `@aws-sdk/client-s3`, `@aws-sdk/s3-request-presigner`; optional test runner.
- `tsconfig.json` — add `@backend/*` alias if `backend/` stays at repo root (AGENTS.md rule).
- `next.config.ts` — review whether `cacheComponents` stays (decision D5).

## Approaches

### A. Auth/session (docs already pick this; confirm)
1. **Supabase Auth + `@supabase/ssr`** — email/password, cookie session, recovery, Admin API for provisioning. Pros: matches docs, no password storage, RLS-friendly. Cons: local auth needs a Supabase stack; recovery needs SMTP. Effort: Medium.
2. Custom credentials + TypeORM sessions — Pros: one DB. Cons: contradicts docs, builds auth you don't need. Effort: High. **Reject.**

### B. Local dev database
1. **Supabase CLI local stack** (Postgres + Auth + Storage + pooler) — highest fidelity, supports auth/recovery locally. Cons: Docker + CLI setup cost. Effort: Medium.
2. **Docker Postgres for migrations + hosted Supabase dev project for auth** — faster start, but two sources of truth. Effort: Low–Medium.

### C. Schema delivery (important)
1. **TypeORM entities + hand-authored SQL inside migrations** for enums, RLS policies, partial indexes, `pgcrypto`, and the `auth.users` FK. Pros: entities drive repositories; SQL handles what TypeORM can't express cleanly. Cons: migrations are large. Effort: Medium.
2. Pure generated migrations — Pros: less SQL. Cons: cannot express RLS/cross-schema FK/partial index reliably. **Reject for RLS.**

### D. Authorization
Service-layer scoping + `requireAuth`/`requireRole` + optimistic `proxy.ts` + defensive RLS (exactly the doc's 4 layers). **Recommend.**

## Recommended Approach

Follow the docs' architecture, adapted to Next 16:

- Single TypeORM `DataSource` in `backend/shared/infrastructure/database/`; migrations run over direct/session connection; runtime uses Supabase pooler (transaction mode); `synchronize: false`.
- Full schema in TypeORM entities + migrations, with hand-authored SQL for enums, RLS, partial indexes and the `auth.users` FK. Seed script creates auth users via service-role Admin API, then profiles + library + one representative model/template/fonts + `app_settings`.
- Auth via `@supabase/ssr`: `src/proxy.ts` (session refresh + optimistic redirects), server client in server actions/route handlers, `use cache: private` DAL helpers, login/logout/recovery pages.
- Authorization: `requireAuth`/`requireRole` + `scopeOrdersFor(profile)` service helpers; route groups per role; RLS mirrors the same rules.
- R2: single `S3Client` (`region: auto`, account endpoint), `getSignedUrl` for private GET/PUT; never public URLs.
- Shell: role-aware nav respecting `cacheComponents` (session bits behind `<Suspense>`), mobile-first base components in Tailwind 4.

## Proposed Chained PR Slices (force-chained, ≤400 lines each)

1. **Foundations & config** — env validation, `@backend/*` alias, backend skeleton, TypeORM `DataSource` singleton, R2 `S3Client` singleton + signed URL helper, healthcheck route, `.env.example`.
2. **Schema core** — enums + `libraries`, `profiles` (with `auth.users` FK) + catalog tables migration.
3. **Schema transactions** — `orders`, `design_versions`, `design_approvals`, `order_assets`, `payment_receipts`, dispatches, `order_status_history`, `app_settings` + indexes migration.
4. **RLS + seeds** — RLS policy migration + seed script (auth users, profiles, library, model/template/fonts, settings).
5. **Auth flows** — Supabase server/browser clients, `proxy.ts`, login/logout/forgot/reset + callback, disabled-account guard.
6. **Authorization** — `requireAuth`/`requireRole`, role route groups + redirects, service scoping helpers, 403 page.
7. **Shell + design system** — root layout, role nav, base components (mobile-first).
8. **Spike + staging** — R2 signed-URL spike route, Vercel staging deploy, S0.6 runbook/docs.

Note: migration PRs may exceed 400 lines because the schema is ~15 tables + 6 enums + RLS. Either split migrations by domain or accept a documented `size:exception` for those slices. This must be decided before apply.

## Decisions Needing User Confirmation

- **D1 Currency** — GTQ (docs default) or USD? Affects `app_settings` seed and `orders.currency` default.
- **D2 Order shape** — one design + quantity (assumed); confirm before the slice builds on it.
- **D3 Local dev DB** — Supabase CLI stack (fidelity) vs Docker Postgres + hosted dev project (speed).
- **D4 Password-recovery email** — Supabase default mailer (rate-limited) vs custom SMTP for staging.
- **D5 `cacheComponents`** — keep it (more correct, forces Suspense around session reads) vs disable for E0 simplicity. Real fork with tradeoffs.
- **D6 Test runner** — add Vitest now (unit commission-snapshot + smoke) vs defer to S8.1.
- **D7 `backend/` location** — root `backend/` + `@backend/*` alias (AGENTS.md literal) vs `src/backend/`.
- **D8 Seed/infra ownership** — client owns provider accounts; who provides credentials now, initial commission %, and the 25 libraries? Blocks S0.1/S0.6 and the seed.
- **D9 Delivery setup** — no git remote; must create GitHub remote + tracker branch before chained PRs start.

## Risks

- **Review budget**: E0 is easily >400 lines per slice; migrations especially. Chained PRs + possible `size:exception` required.
- **`cacheComponents` + auth**: naive `cookies()` reads in layout/guards will fail `next build`. Must design shell/DAL around Suspense and `use cache: private`.
- **Next 16 drift**: `middleware`→`proxy`, async request APIs. The auth doc's `middleware.ts` wording is outdated for this version.
- **RLS vs TypeORM**: TypeORM is a superuser-ish server role; RLS alone does NOT protect data. Service-layer scoping is mandatory and must be tested.
- **Pooler/migrations**: wrong connection mode can break migrations or serverless queries. Direct for migrate, transaction pooler for runtime.
- **Auth provisioning order**: `profiles.id` references `auth.users`; seed must create auth users first via service role, and clean up on failure to avoid orphans.
- **Password recovery**: needs working SMTP + a real staging URL; easy to “look done” without a delivered email.
- **Infra access & timing**: Hito 1 is due today; provider credentials, regions (R2 `enam` availability), and a git remote must exist or S0.1/S0.6 slip.
- **Local auth fidelity**: without a Supabase stack, you cannot test login/recovery locally.
- **No test runner**: acceptance criteria mention automated checks; nothing exists yet.

## Ready for Proposal

**Yes.** Scope is clear and maps to S0.1–S0.6 + the Hito 2 seed enabler. Before proposal, get answers to D1–D9 (at minimum D5, D7, D8, D9 are blocking wiring; D1/D2/D3/D4 can be confirmed in parallel). Orchestrator should tell the user: E0 is one change delivered as a chained PR series (8 slices); confirm currency, local-DB strategy, `cacheComponents` stance, backend location, and provide provider credentials + GitHub remote so implementation can start.

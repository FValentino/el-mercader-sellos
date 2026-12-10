# Tasks: E0 — Platform and Foundations (Hito 1)

## Review Workload Forecast

| Field | Value |
|-------|-------|
| Estimated changed lines | ~1800-2600 (8 slices; migrations may spike) |
| 400-line budget risk | High |
| Chained PRs recommended | Yes |
| Suggested split | PR1 foundations → PR2 schema core → PR3 schema tx → PR4 RLS+seeds → PR5 auth → PR6 authz → PR7 shell → PR8 spike |
| Delivery strategy | force-chained |
| Chain strategy | feature-branch-chain |

Decision needed before apply: No
Chained PRs recommended: Yes
Chain strategy: feature-branch-chain
400-line budget risk: High

### Suggested Work Units

| Unit | Goal | Likely PR | Notes |
|------|------|-----------|-------|
| 1 | Env/singletons/health | PR 1 | Base=`tracker/e0-platform-foundations` (D9). Includes config + health smoke. |
| 2 | Core schema migration | PR 2 | Base=PR 1 branch. Enums/libs/profiles/catalog only. |
| 3 | Transactional schema migration | PR 3 | Base=PR 2 branch. Orders/designs/receipt/dispatch/history/settings. Request `size:exception` only if SQL cannot split. |
| 4 | RLS + seeds | PR 4 | Base=PR 3 branch. Defensive RLS + idempotent seed/runbook. |
| 5 | Auth flows | PR 5 | Base=PR 4 branch. Supabase SSR, proxy, login/logout/recovery. |
| 6 | Authorization guards | PR 6 | Base=PR 5 branch. Guards, scoping, role redirects/403. |
| 7 | App shell | PR 7 | Base=PR 6 branch. Route groups, nav, UI primitives, Suspense boundaries. |
| 8 | Spike + staging proof | PR 8 | Base=PR 7 branch. DB/R2 spike routes + runbook evidence. |

## Phase 1: Foundations (PR 1)

- [x] 1.1 Add deps in `package.json` (`@supabase/ssr`, `@supabase/supabase-js`, `typeorm`, `pg`, `reflect-metadata`, `@aws-sdk/client-s3`, `@aws-sdk/s3-request-presigner`) and run `pnpm install`.
- [x] 1.2 Update `tsconfig.json` (`@backend/*`, decorator metadata flags) and `.env.example` (Supabase/DB/R2/region vars, GTQ default).
- [x] 1.3 Create `backend/shared/infrastructure/env.ts` (server-only env validation, fail-fast categories; no secret leaks).
- [x] 1.4 Create `backend/shared/infrastructure/database/data-source.ts` (single `DataSource`, `synchronize:false`, numeric/string transformer).
- [x] 1.5 Create `backend/shared/infrastructure/storage/r2-client.ts` (single `S3Client`, signed PUT/GET helpers, private keys only).
- [x] 1.6 Create `src/app/api/health/route.ts` (liveness + safe DB/R2 wiring status). Verify: `pnpm run lint` and `pnpm exec tsc --noEmit`.

## Phase 2: Schema Core (PR 2)

- [x] 2.1 Create core enum/entity files under `backend/features/{libraries,profiles,catalog}/entities/` (roles/status/type enums, library, profile, seal model/font/template).
- [x] 2.2 Create `backend/database/migrations/*_core_schema.ts` (SQL: extensions/enums, core tables, `profiles.id` FK to `auth.users`, indexes/constraints).
- [x] 2.3 Add `backend/shared/infrastructure/database/migration-data-source.ts` (direct/session connection for migrations) and `package.json` migration scripts.
- [x] 2.4 Verify migration up/down locally on clean DB (D3 path); confirm no `synchronize` usage.

## Phase 3: Transactional Schema (PR 3)

- [ ] 3.1 Create entities under `backend/features/orders/entities/` (`orders`, `order_designs`, `design_versions`, `design_approvals`, `order_assets`, `payment_receipts`, dispatches, `order_status_history`, `app_settings`).
- [ ] 3.2 Create `backend/database/migrations/*_tx_schema.ts` modeling GTQ multi-design orders: per-design `sale_price`/qty/commission rate+amount snapshot, order-level shipping (100% workshop), one active receipt partial unique index, no ally-cancel-after-submit state path.
- [ ] 3.3 Add SQL for deferrable circular FKs (`orders`↔`order_designs` current/approved version refs) and required indexes.
- [ ] 3.4 Verify migration up/down + numeric transformer round-trip on local DB.

## Phase 4: RLS + Seeds (PR 4)

- [ ] 4.1 Create `backend/database/migrations/*_rls_policies.ts` (defensive RLS mirroring service rules: ally scoped by `library_id`; admin/workshop roles as defined).
- [ ] 4.2 Create `backend/database/seeds/seed-dev.ts` (idempotent): service-role auth users → profiles/roles, one library, model/template/fonts, `app_settings` (GTQ, commission % placeholder from D8).
- [ ] 4.3 Add gradual library-load SQL path/doc `backend/database/seeds/load-libraries.sql` (bulk direct SQL, no admin UI).
- [ ] 4.4 Verify seed rerun idempotency and cleanup-on-failure behavior on local DB.

## Phase 5: Authentication (PR 5)

> Deviation (approved): keep the existing custom auth (bcrypt + HMAC `app_session` cookie + Resend reset), not Supabase Auth. 5.1 is superseded by the custom-auth backend already in place. PR5a implements pages/actions + role homes; PR5b handles proxy + private DAL caching.

- [ ] 5.1 Create `backend/shared/auth/{server.ts,browser.ts,admin.ts,update-session.ts}` using `@supabase/ssr` `getAll/setAll`. (Superseded by custom auth — not applicable.)
- [x] 5.2 Create `src/proxy.ts` (Node runtime) for session refresh + optimistic protected-route redirects only. (PR5b: validates signed `app_session` cookie with no DB access; redirects unauthenticated protected routes to `/login?next=...`; redirects authenticated auth routes to `/orders` optimistically. No rolling refresh to avoid bypassing sessionVersion revocation.)
- [x] 5.3 Create `backend/shared/auth/dal.ts` (`getCurrentProfile`, `use cache: private`-compatible) and disabled-profile guard. (PR5b: implemented as `src/features/auth/backend/dal.ts` to match existing auth structure; `use cache: private` + `cacheLife`; preserves disabled-profile + sessionVersion checks; page guards redirect.)
- [x] 5.4 Create auth routes/pages: `src/app/(auth)/login/page.tsx`, `forgot-password/page.tsx`, `reset-password/page.tsx`; wire server actions for sign-in/out/recovery. (PR5a: custom-auth login/logout/recovery pages + server actions + role homes. Supabase `auth/callback` route not needed for token-based custom recovery.)
- [ ] 5.5 Verify manual flows on staging/local: login/logout, recovery, expired session redirect, disabled user blocked (D4 SMTP). (Pending live DB/Resend; D4 unresolved.)

## Phase 6: Authorization (PR 6)

- [ ] 6.1 Create `backend/shared/auth/guards.ts` (`requireAuth`, `requireRole`) and safe deny/redirect helpers. (PR6a partial: `requireAuth`/`requireRole` API guards exist at `src/features/auth/backend/guards/`; page guards `requirePageAuth`/`requirePageRole`/`roleHomePath` exist at `src/features/auth/backend/guards/require-page-role.ts`. Not consolidated into `backend/shared/auth/guards.ts` because project keeps auth in `src/features/auth/backend/` per existing convention.)
- [ ] 6.2 Create `backend/features/orders/services/order-scope.ts` (`scopeOrdersFor`, `assertLibraryAccess`) and DTO/mappers in `backend/features/orders/types/`. (BLOCKED: Phase 3 orders/library schema+entities do not exist yet; do not invent.)
- [ ] 6.3 Apply guards in protected layouts/handlers; add `src/app/403/page.tsx` (or not-found scoped response for cross-library ID). (PR6a partial: `(admin)/(workshop)/(orders)` layouts enforce role via `requirePageRole` + `<Suspense>`; `src/app/403/page.tsx` added; `requirePageRole` now redirects to `/403` on wrong role. API handlers keep throw-based `requireAuth`/`requireRole`. Cross-library not-found scoping deferred with 6.2.)
- [ ] 6.4 Verify cross-library denial: Ally A cannot list/read/mutate Library B order/receipt/assets (service layer + RLS present). (BLOCKED: depends on Phase 3/4 + 6.2.)

## Phase 7: Application Shell (PR 7)

- [ ] 7.1 Create role route groups/homes: `src/app/(admin)/admin/page.tsx`, `(workshop)/workshop/page.tsx`, `(orders)/orders/page.tsx`, `(account)/account/page.tsx` with minimal placeholders.
- [ ] 7.2 Update `src/app/layout.tsx` and `src/app/globals.css` for mobile-first tokens/layout; render session nav behind `<Suspense>`.
- [ ] 7.3 Create shell/UI primitives in `src/features/shell/components/` and `src/components/ui/` (nav, container, button/link, field, feedback) — no Hito 2+ actions.
- [ ] 7.4 Verify `cacheComponents` build safety (D5): `pnpm run build` passes; no unguarded `cookies()` boundary errors.

## Phase 8: Spike, Verification, and Runbook (PR 8)

- [ ] 8.1 Create guarded spike routes `src/app/api/spike/db/route.ts` and `src/app/api/spike/r2/route.ts` (DB read/write-safe check; signed PUT/GET proof; no public objects).
- [ ] 8.2 Add runbook `docs/e0-verification-runbook.md` (env vars, commands, staging evidence, cleanup, D3/D4/D5/D6/D8/D9 status).
- [ ] 8.3 Run verification: `pnpm run lint`, `pnpm exec tsc --noEmit`, `pnpm run build`; execute staging spike and record evidence.
- [ ] 8.4 Confirm acceptance: 3 roles reach homes, cross-library isolation, R2 signed flow works on Vercel, migrations/seeds clean.

## Dependencies / Open Decisions

- D3 local DB path; D4 SMTP; D5 keep/disable `cacheComponents`; D6 Vitest now/defer (no runner configured; use lint/tsc/build/manual).
- D8 credentials/commission %/25 libraries; D9 GitHub remote + tracker branch (blocks PR 1 creation/push).
- Resolved: GTQ; multi-design per-line commission; one order-level receipt; shipping 100% workshop; no post-submit ally cancel; "Rehacer/Modificar" deferred.

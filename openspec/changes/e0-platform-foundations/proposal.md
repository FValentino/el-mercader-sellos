# Proposal: E0 — Platform and Foundations (Hito 1)

## Metadata
- **Change**: `e0-platform-foundations` (E0 / S0.1–S0.6)
- **Date**: 2026-12-08 (updated)
- **Execution mode**: interactive | **Artifact store**: hybrid (OpenSpec + Engram)
- **Delivery**: force-chained, feature-branch-chain (PR #1 → tracker; next → previous PR); review budget 400 lines/unit (approval to exceed)
- **Depends on**: `exploration.md` (this change)

## Intent
Establish the production-grade foundation (infra, schema, auth, authz, shell) so Hito 2 can ship the end-to-end order vertical slice on real seeded data. Resolves greenfield scaffold gaps and the plan/DB mismatch on order shape, money model, and currency (now confirmed: GTQ, multi-design orders, single order-level receipt, per-design commission).

## Scope
### In Scope
- S0.1 Provision Supabase (us-east-1), Vercel (iad1), R2 (enam); staging deploy wired to DB+R2; env validation.
- S0.2 Full schema as TypeORM entities + SQL migrations (enums, tables, indexes, defensive RLS, `auth.users` FK); runs clean local + Supabase (direct/session conn). Schema models N `order_designs` per order and **one** order-level `payment_receipt`.
- S0.3 Email/password auth (Supabase `@supabase/ssr`), cookie session, recovery; 3 roles reach role home.
- S0.4 Server guards (`requireAuth/requireRole`), `src/proxy.ts` optimistic redirects, service-layer scoping; ALLY_POINT isolated to own library.
- S0.5 Role-based app shell + mobile-first base design system (session UI behind `<Suspense>` per Next 16 `cacheComponents`).
- S0.6 Spike proof: Next.js + TypeORM (pooler) + R2 signed URL on Vercel. Minimum seed (roles/users/library/model/template/fonts/settings); libraries loadable gradually (bulk via direct SQL when speed needed).

### Out of Scope
- Hito 2+ flows (order wizard/editor, payments, production, dispatch) beyond seeded data/contracts.
- Post-submit cancellation and the ally "Rehacer/Modificar" operator-coordination workflow (product rule; E0 must not block it).
- Public self-registration, MFA/social login, client accounts.

## Capabilities
> Contract for sdd-spec. `openspec/specs/` has no existing specs.

### New Capabilities
- `platform-infrastructure`: Supabase/Vercel/R2 provisioning, env config, singletons (TypeORM `DataSource`, R2 `S3Client`), healthcheck.
- `database-schema-migrations`: Domain schema/migrations/seeds. Orders hold N designs (per-design sale price + qty; per-design commission snapshot using bookstore rate at order time); order total = sum of design totals; shipping stored separately, added 100% to workshop net; **one receipt per order**, payment/approval reviewed at order level; libraries seeded gradually.
- `user-authentication`: Email/password login, logout, cookie session refresh, password recovery, disabled-account guard.
- `role-authorization`: Role guards, route protection, service scoping, defensive RLS; ally-library isolation.
- `application-shell`: Role route groups, nav, base UI primitives, responsive layout.
- `technical-validation-spike`: Vercel staging runbook proving DB pooler + R2 signed URL.

### Modified Capabilities
- None.

## Approach
- Follow `AGENTS.md`: root `backend/` (`@backend/*` alias), vertical-slice + MVC-where-justified, single TypeORM `DataSource` (infra-only), DTOs/mappers in `features/*/types/` (no ORM entities exposed). Next 16: `src/proxy.ts` (Node runtime), async request APIs, session reads via DAL/`use cache: private` + `<Suspense>` (respect/gate `cacheComponents` per D5).
- Auth: `@supabase/ssr` (`getAll/setAll`); proxy refreshes session only (no DB authz). RLS mirrors service rules but is defense-in-depth (TypeORM server role).
- Schema reflects confirmed rules: currency GTQ; `orders` 1→N `order_designs` (design, qty, `sale_price`, `commission_rate`/`amount` snapshot per design); order total = Σ(design price × qty); shipping stored separately and credited 100% to workshop; single `payment_receipt` per order with order-level approval status; money as `numeric` + transformer.
- Order lifecycle: once submitted with receipt the ally cannot cancel; a later "Rehacer/Modificar" (communicate with operator to adjust payment up/down) is a Hito 2+ workflow — E0 schema/status must leave room without modeling it now.
- Libraries: seed minimum + support gradual/bulk loading (direct SQL path documented); no admin bulk-import UI in E0.
- Chained PRs by domain (infra → schema core → schema tx/RLS → seeds → auth → authz → shell → spike) to respect 400-line budget; migration slices may request documented `size:exception`.

## Affected Areas
| Area | Impact | Description |
|------|--------|-------------|
| `backend/shared/infrastructure/database/` | New | `DataSource` singleton, migration runner config. |
| `backend/shared/infrastructure/storage/` | New | R2 `S3Client` singleton + signed URL helper. |
| `backend/shared/auth/` | New | Supabase server/browser clients, DAL, `requireAuth/requireRole`. |
| `backend/features/*/{entities,repositories,services,types}` | New | Profiles/libraries/catalog/orders(designs,receipt) entities, repos, DTOs/mappers. |
| `backend/database/migrations/`, `backend/database/seeds/` | New | SQL migrations (enums/RLS/FK/indexes) + idempotent seed. |
| `src/proxy.ts` | New | Session refresh + optimistic route protection. |
| `src/app/(auth)/*`, `src/app/(admin|workshop|orders|account)/*` | New | Auth pages + role route groups/homes. |
| `src/app/layout.tsx`, `src/app/globals.css` | Modified | Shell, Suspense session nav, base tokens. |
| `package.json`, `tsconfig.json`, `next.config.ts`, `.env.example` | Modified | Deps, `@backend/*` alias, cacheComponents decision, env template. |

## Risks
| Risk | Likelihood | Mitigation |
|------|------------|------------|
| `cacheComponents` + `cookies()` build failures | High | DAL + `<Suspense>`; decide D5 before shell/guards. |
| Migration/PR size exceeds 400 lines | High | Split by domain; documented `size:exception` only for generated/schema SQL. |
| RLS assumed primary (TypeORM server role) | Med | Mandatory service scoping + authz tests (S8.1). |
| Pooler/migration misconfig (Supabase) | Med | Direct/session for migrations, transaction pooler for runtime; smoke in spike. |
| Recovery email undelivered (SMTP) | Med | Verify end-to-end on staging; confirm provider (D4). |
| Missing provider creds/remote blocks S0.1/S0.6 | High | D8/D9 gates before apply; track as blockers. |

## Rollback Plan
- Revert chained PRs in reverse order (feature-branch-chain) to restore scaffold; keep DB forward-only via down migrations per slice where safe.
- Disable staging promotion / revert Vercel env to previous deployment; rotate leaked keys; drop E0-only seeded rows via rollback seed script. No prod data exists pre-Hito 2.

## Dependencies
- Supabase/Vercel/R2 credentials + regions (D8), GitHub remote + tracker branch (D9).
- Confirmed product rules: GTQ; multi-design orders with per-design price/qty and per-design commission snapshot (bookstore rate at order time); shipping separate, 100% to workshop; one receipt per order with order-level approval; libraries loadable gradually.

## Success Criteria
- [ ] Staging URL live; DB+R2 wired; migrations+seed run clean locally and on Supabase.
- [ ] Schema supports N designs/order with per-design price, qty, commission snapshot; single receipt per order; shipping separate.
- [ ] Admin/Workshop/Ally log in, recover password, land on role home; disabled user blocked.
- [ ] Ally cannot read/mutate another library's data (service guard + RLS policy present).
- [ ] R2 signed PUT/GET works from Vercel spike route (no public objects).
- [ ] `pnpm run lint` and `pnpm exec tsc --noEmit` pass; build succeeds under chosen cacheComponents mode.

## Open Decisions (blocking / to confirm)
- **D3** Local DB: Supabase CLI full stack vs Docker Postgres + hosted dev auth.
- **D4** Recovery SMTP/provider for staging.
- **D5** Keep `cacheComponents: true` (Suspense discipline) vs disable for E0 simplicity.
- **D6** Add Vitest now vs defer to S8.1.
- **D7** Root `backend/` + `@backend/*` alias (AGENTS.md default — assumed unless user overrides) vs `src/backend/`.
- **D8** Provider credentials, initial commission %, 25 libraries list.
- **D9** Create GitHub remote + tracker branch (required for feature-branch-chain).
- **Resolved**: Currency = GTQ. Order holds N designs, each with own sale price/qty; total = sum of designs. Commission per design = rate% × (price × qty), rate snapshotted at order time; shipping separate → 100% workshop. Single receipt per order; approval at order level. Libraries loaded gradually (bulk via SQL if needed). Post-submit no ally cancellation; "Rehacer/Modificar" operator coordination is Hito 2+ and E0 must not block it.

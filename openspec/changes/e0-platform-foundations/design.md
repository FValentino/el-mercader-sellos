# Design: E0 — Platform and Foundations (Hito 1)

## Technical Approach

Greenfield Next.js 16 + TypeORM + Supabase Auth/R2, delivered as 8 chained PR slices. `src/proxy.ts` refreshes the Supabase session (optimistic only); a `use cache: private` DAL resolves the profile; `requireAuth/requireRole` + service scoping are the real gate; RLS mirrors rules as defense-in-depth. Backend at root `backend/` (`@backend/*`), one TypeORM `DataSource`, DTOs/mappers in feature `types/`. Orders hold N `order_designs` (per-design price/qty/commission); one order-level receipt; shipping → 100% workshop.

## Architecture Decisions

| Decision | Choice | Alternatives / tradeoff | Rationale |
|---|---|---|---|
| Proxy vs middleware | `src/proxy.ts`, Node runtime, `@supabase/ssr` `updateSession` | Keep `middleware.ts` | v16 renames middleware→proxy; no edge runtime |
| `cacheComponents` (D5) | **Keep `true`**; session via `use cache: private` DAL + `<Suspense>`; `export const instant=false` escape hatch | Disable for E0 | Correctness/perf; cost is Suspense discipline |
| Proxy authorization scope | Auth-presence redirects only | Mirror role into signed cookie | Proxy must not do DB authz; role redirect belongs in `requireRole` |
| Order shape | `orders` header 1→N `order_designs` (price, qty, commission snapshot, version refs) | Keep single-design on `orders` | Confirmed product rule; per-design commission math |
| Money | `numeric` + transformer → `string`; single `round(,2)` at snapshot | float/decimal.js | Avoid drift; plain strings cross the mapper boundary |
| Migrations | TypeORM entities + hand-authored SQL (enums, partial indexes, RLS, `auth.users` FK) | Pure generated | TypeORM can't express RLS/cross-schema/partial indexes cleanly |
| DB connections | Runtime = Supavisor transaction pooler; migrate = direct/session; `synchronize:false` | Single URL everywhere | Serverless safety + migration reliability; exact params verified in spike |
| Authorization | Service-layer scoping primary; RLS defensive | RLS-primary | TypeORM connects as server role; RLS alone does not protect |
| DB seeds | Service-role Admin API users → profiles; idempotent; cleanup on failure | SQL-only seeds | `profiles.id → auth.users`; avoids orphans |

**Schema reconciliation with `docs/base-de-datos.md`:** dispatches stay order-level. `design_versions`, `design_approvals`, `current/approved_design_version_id`, `seal_model_id` move to `order_designs`. Circular FK added via `ALTER ... DEFERRABLE` after both tables exist. One active `payment_receipt` per order via partial unique index (`status IN ('PENDING','APPROVED')`); rejected rows retained.

## Data Flow

```
Login: /login form → server action → supabase.auth.signInWithPassword
   → @supabase/ssr setAll(cookies) → redirect(roleHome)

Every request: proxy.ts → getUser() refresh → optimistic redirect if no cookie
   → layout/page → getCurrentProfile() [use cache: private] → requireRole(...)
   → service(profile) scopes query by library_id → repository → DataSource

order_total = Σ(price*qty); commission = round(rate*(price*qty),2) per design
   net_to_workshop = Σ(line - commission) + shipping_amount
```

## File Changes

| File | Action | Description |
|---|---|---|
| `backend/shared/infrastructure/env.ts` | Create | Server-only env validation |
| `backend/shared/infrastructure/database/data-source.ts` | Create | Singleton `DataSource`; money transformer |
| `backend/database/migrations/*.ts` | Create | Enums, core/tx schema, RLS (SQL) |
| `backend/database/seeds/*.ts` | Create | Idempotent seed; Admin API users |
| `backend/shared/infrastructure/storage/r2-client.ts` | Create | `S3Client` (`region:auto`) + signed PUT/GET |
| `backend/shared/auth/{server,browser,admin,update-session,dal,guards}.ts` | Create | Supabase clients, `getCurrentProfile`, guards |
| `backend/features/{libraries,profiles,catalog,orders,settings}/{entities,repositories,services,types}` | Create | Domain, scoping, DTO/mappers |
| `src/proxy.ts` | Create | Session refresh |
| `src/app/(auth)/{login,forgot-password,reset-password}/…`, `auth/callback/route.ts` | Create | Auth flows |
| `src/app/(admin|workshop|orders|account)/…` | Create | Role groups/homes |
| `src/app/api/{health,spike/db,spike/r2}/route.ts` | Create | Health + guarded spike proofs |
| `src/app/layout.tsx`, `globals.css`, `src/components/ui/*`, `src/features/shell/*` | Modify/Create | Shell, Suspense nav, tokens, primitives |
| `package.json`, `tsconfig.json`, `next.config.ts`, `.env.example` | Modify | Deps, alias, env template |

## Interfaces / Contracts

```ts
requireAuth(): Promise<{ user: User; profile: Profile }>        // redirect('/login')
requireRole(...roles: Role[]): Promise<{ user; profile }>       // redirect('/403')
scopeOrdersFor(profile): QueryBuilder                            // filters library_id for ALLY_POINT
assertLibraryAccess(profile, order): void                        // throw → not-found scoped
```

## Testing Strategy

| Layer | What | Approach |
|---|---|---|
| Unit | commission/order-total math, money transformer, env validator | Pure functions; Vitest (see D6) |
| Integration | migrations up/down, pooler read/write | Local run + spike route on staging |
| Manual/E2E | login, recovery, role redirect, cross-library denial | Staging runbook (S0.6) |

## Migration / Rollout

Force-chained, feature-branch-chain (PR #1 → tracker; later → previous PR). Slices: (1) foundations/singletons/health, (2) schema core, (3) schema tx, (4) RLS+seeds, (5) auth, (6) authorization, (7) shell, (8) spike/staging. Migration slices may request documented `size:exception`. Down migrations where safe; no prod data pre-Hito 2.

## Open Questions

- **D3** Local DB: recommend Supabase CLI stack (auth fidelity); fallback Docker + hosted.
- **D4** Recovery SMTP: recommend custom SMTP (Resend) for staging.
- **D5** `cacheComponents`: recommend keep.
- **D6** Test runner: recommend **add Vitest now**, pure math/guards only.
- **D8** Provider creds, initial commission %, 25-library list — blocker before apply.
- **D9** GitHub remote + tracker branch — blocker before PR #1.
- Verify exact Supavisor pooler params (`sslmode`, prepared statements off) in S0.6 spike.

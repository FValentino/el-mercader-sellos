# Verification Report — S0.3 Authentication (Phase 5)

**Change**: `e0-platform-foundations`
**Scope**: S0.3 (Autenticación, Hito 0 / E0) — Phase 5 + minimal role landing
**Mode**: Standard (Strict TDD inactive; no test runner configured per D6)
**Date**: 2026-12-09

## Executive Summary

The S0.3 authentication implementation is code-complete and builds cleanly. Login/logout
(email+password), HMAC-signed `app_session` cookie session, password recovery (hashed,
single-use, 30-min tokens via Resend), and role-home landing for the three roles are all
implemented and wired. `pnpm run lint`, `pnpm exec tsc --noEmit`, and `pnpm run build` all
pass; the build confirms role homes render as Partial Prerender behind `<Suspense>` and the
proxy is registered.

`S0.3` **cannot be declared "terminado" yet**: task 5.5 (manual end-to-end flow verification
against a live DB + Resend) is still pending, and the auth schema is only reproducible via
ad-hoc SQL docs, not via the `pnpm migration:*` scripts (which point at a nonexistent
`backend/` path). No automated tests exist, so spec scenarios are proven by static code +
build only, not runtime.

## Completeness — Phase 5

| Metric | Value |
|--------|-------|
| Tasks total (Phase 5) | 5 |
| Tasks complete ([x]) | 3 (5.2, 5.3, 5.4) |
| Tasks superseded / N/A | 1 (5.1) |
| Tasks incomplete | 1 (5.5 — pending live DB/Resend) |

> Whole-change note: Phase 5 is the scope here. Phase 3/4/6/7/8 remain unchecked (out of
> scope). Phase 2 is marked `[x]` in tasks.md but no TypeORM migrations exist in the tree
> today (see WARNING) — tasks.md status is not reliably reflected by the working tree.

## Build & Tests Execution

**Lint**: ✅ Passed
```text
$ eslint
EXIT_LINT=0
```

**Type-check**: ✅ Passed
```text
$ pnpm exec tsc --noEmit
EXIT_TSC=0
```

**Build**: ✅ Passed (Next.js 16.5.1, Turbopack, Cache Components enabled)
```text
✓ Compiled successfully
✓ Generating static pages (12/12)
Route (app)
┌ ○ /
├ ○ /_not-found
├ ◐ /admin
├ ƒ /api/auth/forgot-password
├ ƒ /api/auth/reset-password
├ ○ /forgot-password
├ ○ /login
├ ◐ /orders
├ ○ /reset-password
└ ◐ /workshop
ƒ Proxy (Middleware)
```

**Tests**: ➖ Not available — no test runner/config/deps (D6 defers Vitest). No runtime coverage.
**Coverage**: ➖ Not available.

## Spec Compliance Matrix (S0.3 acceptance)

| Acceptance point | Static evidence | Runtime proof | Result |
|---|---|---|---|
| Login with email + password | `src/features/auth/actions/auth.actions.ts` (`loginAction`), `backend/auth.service.ts` (`login` + bcrypt), `(auth)/login/{page,login-form}.tsx` | none (blocked) | ⚠️ PARTIAL (code + build only) |
| Logout | `auth.actions.ts` (`logoutAction` → `logout` → `clearSessionCookie`), `components/logout-button.tsx` | none | ⚠️ PARTIAL |
| Cookie session | `security/session-token.ts` (HMAC-SHA256, 8h, `sessionVersion`), `security/session-cookie.ts` (HttpOnly, Secure in prod, SameSite=Lax), `dal.ts` | none | ⚠️ PARTIAL |
| Password recovery | `(auth)/forgot-password/*`, `(auth)/reset-password/*`, `services/password-reset.services.ts`, `repositories/password-reset.repository.ts`, `email/resend-*`, `api/auth/*/route.ts` | none (blocked: DB + Resend) | ⚠️ PARTIAL |
| 3 roles reach role home | `(admin)/admin/page.tsx`, `(workshop)/workshop/page.tsx`, `(orders)/orders/page.tsx` → `requirePageRole`; `roleHome()` in action; `roleHomePath()` in DAL | none | ⚠️ PARTIAL |

All five points are implemented, compiled, and built. None are proven at runtime because no
DB/Resend is configured here and no test runner exists.

## Correctness — Static Evidence (per acceptance point)

| Requirement | Status | Notes |
|---|---|---|
| Login (email+password) | ✅ Implemented | bcrypt verify (salt 12, 72-byte cap); rate limits per EMAIL (5/15m) and IP (20/15m); generic error message; inactive users rejected at login. |
| Logout | ✅ Implemented | `clearSessionCookie` sets empty cookie with `maxAge:0`/`expires:epoch`; redirect `/login`. |
| Session cookie | ✅ Implemented | Signed `payload.signature` (base64url), HMAC-SHA256 via `node:crypto`, `timingSafeEqual`, expiry + `sessionVersion` checks; HttpOnly/Secure(prod)/Lax/Path=/. |
| Password recovery | ✅ Implemented | 32-byte token, SHA-256 stored (never raw), single-use + 30-min expiry, atomic consume, invalidates prior tokens, increments `session_version`; no email enumeration. |
| Disabled user / revocation | ✅ Implemented | DAL returns `null` on `!isActive` or `session.v !== profile.sessionVersion`; page guards redirect. |
| 3 roles → home | ✅ Implemented | ADMIN→`/admin`, WORKSHOP_OPERATOR→`/workshop`, ALLY_POINT→`/orders`; page `requirePageRole` enforces exact role. |
| No secret leakage | ✅ Verified | `.env*` gitignored (only `.env.example` tracked); `passwordHash` `select:false`, never in DTO; secrets only in server modules; Resend/composition use `server-only`. |
| Open redirect | ✅ Not present | `proxy.ts` sets `?next=` but `loginAction` ignores it and always redirects by role. |

## Coherence — Design

| Decision | Followed? | Notes |
|---|---|---|
| Custom auth (bcrypt + HMAC `app_session` + Resend) over Supabase Auth | ✅ Yes (approved deviation) | `design.md`/`login-autenticacion.md` still say `@supabase/ssr`; superseded by hard decision. |
| `src/proxy.ts` Node runtime, optimistic redirects only, no DB | ✅ Yes | Node `node:crypto` compiles; matcher excludes `api/_next/static/image/favicon/assets`. No cookie reissue (preserves `sessionVersion` revocation). |
| Private cached DAL + `<Suspense>` | ✅ Yes | `dal.ts` uses `"use cache: private"` + `cacheLife`; role homes wrapped in `<Suspense>` (build shows ◐). |
| DAL location | ⚠️ Deviates | Implemented at `src/features/auth/backend/dal.ts` (not `backend/shared/auth/dal.ts`); `current-user.ts` re-exports for compatibility. |
| Admin superuser view access (`/workshop`, `/orders`) | ❌ Not yet | Page guards allow exact role only; ADMIN visiting `/workshop` is redirected to `/admin`. Deferred to Phase 6 per plan. |
| Root `backend/` + TypeORM migrations | ❌ Not present | Code lives under `src/{domain,features,shared/backend}`; no `backend/`, no migrations, migration scripts broken. |

## Task-by-Task (Phase 5)

| Task | Status | Evidence |
|---|---|---|
| 5.1 Supabase SSR clients | ✅ N/A (superseded) | Approved hard decision; custom auth replaces it. |
| 5.2 `src/proxy.ts` optimistic redirects | ✅ PASS | `src/proxy.ts` verifies signed cookie (no DB), protects `/admin,/workshop,/orders,/account`, redirects auth routes to `/orders`. |
| 5.3 Private DAL + disabled guard | ✅ PASS | `src/features/auth/backend/dal.ts` — `use cache: private`, `isActive` + `sessionVersion` enforcement, `requirePageAuth/Role`, `roleHomePath`. |
| 5.4 Auth pages/actions/routes | ✅ PASS | login/forgot/reset pages + forms; `loginAction/logoutAction/requestPasswordResetAction/resetPasswordAction`; `/api/auth/forgot-password`, `/api/auth/reset-password`. |
| 5.5 Manual flow verification (DB+Resend) | ❌ PENDING | Requires live DB + Resend (D4). Not executed here. This is the gate for S0.3 "terminado". |

## Security / Logic Review

- ✅ Password hashing: bcrypt (12 rounds), 72-byte guard, `password_hash` never selected by default.
- ✅ Session token: HMAC-SHA256, constant-time compare, length/structure/expiry validation, `v` (sessionVersion).
- ✅ Reset tokens: 256-bit random, SHA-256 at rest, single-use, 30-min TTL, transactional consume, prior-token invalidation, email-failure rollback.
- ✅ Anti-enumeration: request returns generic success regardless of email existence.
- ✅ Cookie flags: HttpOnly, Secure (prod), SameSite=Lax, Path=/.
- ⚠️ No rate limit on `/forgot-password` request path (potential email-bombing vector).
- ⚠️ `getCurrentUser` caches with `cacheLife({ stale: 60 })` → revocation of a disabled/`sessionVersion`-invalidated session may lag up to ~60s.
- ℹ️ `resetPassword` hashes the new password (bcrypt) before token validity is confirmed → wasted CPU on invalid tokens (minor DoS surface).

## Issues Found

**CRITICAL**
- 5.5 runtime acceptance is unproven: login/logout/recovery/disabled-user and "3 roles reach home" have not been executed end-to-end (needs live DB + Resend). S0.3 cannot be marked "terminado" until this runs.

**WARNING**
- No TypeORM migrations in the tree; `package.json` `migration:*` scripts reference a nonexistent `backend/shared/infrastructure/database/migration-data-source.ts`. Auth schema (profiles `password_hash`/`session_version`, `password_reset_tokens`, `auth_rate_limits`) exists only as ad-hoc SQL in `docs/sqls/` (`create-database.sql` + `chage-auth-structure.sql`). Not reproducible via the documented migration commands.
- `src/app/api/health/route.ts` (tasks 1.6) is absent from the working tree.
- Central env validation (task 1.3, `env.ts`) is absent; only inline checks exist (`AUTH_SESSION_SECRET` in `session-token.ts`/`rate-limit.repository.ts`).
- ADMIN is not treated as superuser for `/workshop` and `/orders` (design §4); deferred to Phase 6.

**SUGGESTION**
- Add rate limiting to password-reset requests.
- Reconsider `cacheLife({ stale: 60 })` for auth revocation latency, or document the ≤60s window.
- Validate reset token before running bcrypt on the new password.
- `/account` is in the proxy protected list but has no route (404); root `/` still serves the default Next.js page (no redirect to `/login`).
- `?next=` is captured by the proxy but unused by login; either honor it (validated against same-origin/allowlist) or drop it.

## What Cannot Be Verified Here

- Actual credential check against `public.profiles` (no DB configured / no `DATABASE_URL`).
- Cookie issuance/expiry/revocation behavior at runtime across refresh.
- Password-reset email delivery via Resend and the full forgot→email→reset→login cycle.
- Disabled-user and `sessionVersion` revocation at runtime.
- Three roles logging in and landing on their homes in a browser.

## Verdict

**PASS WITH WARNINGS** — S0.3 implementation is code-complete, lint/tsc/build all pass, and
static security review is clean. **S0.3 is not "terminado"**: the remaining gate is task 5.5
(manual E2E on live DB + Resend), plus the schema-reproducibility gap (migrations absent)
should be resolved or explicitly accepted before relying on fresh-environment setup.

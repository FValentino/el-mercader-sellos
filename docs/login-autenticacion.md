# Authentication & Authorization Design — Sistema de Gestión de Sellos

**Status:** Draft for Milestone 1 approval
**Auth provider:** Supabase Auth (email + password)
**Session:** cookie-based, server-rendered (Next.js App Router + `@supabase/ssr`)
**Roles:** `ADMIN`, `WORKSHOP_OPERATOR`, `ALLY_POINT`
**Related:** `base-de-datos.md` (schema), `planificacion-8-semanas.md` (milestones)

> Source-of-truth technical document. Spanish explanation in `login-autenticacion.es.md`.

---

## 1. Goals

- Three roles log in with email + password from the browser, no local install.
- An **ALLY_POINT** only sees its own library's orders and economics.
- **ADMIN** manages users, libraries, catalog and settings.
- **WORKSHOP_OPERATOR** reviews payments, production and shipments.
- No public self-registration. Users are created by the Admin.
- Authorization is enforced server-side, never trusted from the client.

---

## 2. Identity model

- Credentials live in Supabase `auth.users`.
- The application profile lives in `public.profiles` (`id = auth.users.id`), holding `role`, `library_id`, `full_name`, `is_active`.
- A profile with `is_active = false` cannot use the app even if the auth user still exists.

### User provisioning (Admin only)

1. Admin submits name, email, temporary password, role and (for allies) library.
2. Backend calls the Supabase Admin API with the **service role key** (server-only) to create the auth user.
3. Backend inserts the matching `profiles` row.
4. If profile insert fails, the auth user is deleted to avoid an orphan.
5. The user signs in and may change the password.

New users are created only through this flow. No public sign-up route exists.

---

## 3. Sign-in / sign-out / recovery

- **Sign-in:** `/login` form → server action → `supabase.auth.signInWithPassword`. On success, the session cookie is set and the user is redirected by role.
- **Sign-out:** server action → `supabase.auth.signOut()` → redirect to `/login`.
- **Password recovery:** `/forgot-password` → `resetPasswordForEmail` → email link → `/auth/callback` exchanges the code → `/reset-password` sets the new password.
- **Session refresh:** Next.js `middleware.ts` calls `updateSession` on every request to refresh cookies, per the official `@supabase/ssr` pattern.
- **Disabled account:** after auth, the server guard checks `profiles.is_active`; if false, signs out and shows a message.

---

## 4. Route map and role access

| Route group | Allowed roles | Purpose |
|---|---|---|
| `/login`, `/forgot-password`, `/auth/*`, `/reset-password` | public | Auth flows |
| `/admin/*` | `ADMIN` | Users, libraries, catalog, pricing, settings |
| `/workshop/*` | `WORKSHOP_OPERATOR`, `ADMIN` | Payment review, production, shipments |
| `/orders/*` | `ALLY_POINT`, `ADMIN` | Create/consult own orders |
| `/account/*` | any authenticated | Profile, change password |

Redirect after login: `ADMIN` → `/admin`, `WORKSHOP_OPERATOR` → `/workshop`, `ALLY_POINT` → `/orders`.

Admin is treated as a superuser and may open workshop and order views for support.

---

## 5. Authorization layers (defense in depth)

1. **Route middleware (UX):** blocks unauthenticated requests and wrong-role navigation early.
2. **Server guards (primary gate):** `requireAuth()` and `requireRole(...)` run in layouts, server actions and route handlers. They load the current profile and reject on mismatch.
3. **Service-layer scoping (primary data rule):** every query enforces ownership.
   - `ALLY_POINT`: always filter `orders.library_id = profile.library_id`; reads of `payment_receipts`, `order_assets` and `design_*` are joined through the scoped order.
   - `WORKSHOP_OPERATOR`: read all orders; write only status, payments, production and shipments.
   - `ADMIN`: full scope.
4. **RLS (defense-in-depth):** enabled on all domain tables with policies mirroring the rules above. Because TypeORM connects with a server role, RLS is a safety net, not the only control.

**Key decision:** data access uses a single TypeORM `DataSource` (project standard), so the app layer is the primary authorization boundary. Direct browser access to Postgres is not possible; Supabase anon access to domain tables is denied by RLS.

---

## 6. Server helper contract

```
requireAuth()                 -> { user, profile } | redirect('/login')
requireRole('ADMIN')          -> { user, profile } | redirect('/403')
scopeOrdersFor(profile)       -> query builder already filtered by role
assertLibraryAccess(profile, order) -> throws if ally accesses another library
```

Rules:
- Never read role or `library_id` from request body, query string or client state.
- Always resolve the profile from the verified session on the server.
- Every money/status mutation writes an `order_status_history` row with the acting user.

---

## 7. Environment variables

| Variable | Scope | Notes |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | client + server | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | client + server | Auth only; RLS-protected |
| `SUPABASE_SERVICE_ROLE_KEY` | server only | Admin API + privileged ops; never exposed |
| `DATABASE_URL` | server only | Supabase pooler connection for TypeORM |
| `R2_*` credentials | server only | Signed URL generation |

Secrets live in Vercel env vars per environment (staging/production). None are committed.

---

## 8. Security notes

- Password policy and login rate limiting delegated to Supabase Auth settings (minimum length, lockout).
- All auth cookies are `HttpOnly`, `Secure` in production, `SameSite=Lax`.
- CSRF handled by Next.js server actions; no custom token needed for those flows.
- No secrets in client bundles; the service role key is only imported in server-only modules.
- Session cookies are refreshed centrally to avoid stale sessions in server components.
- File access is never public: the backend checks role + order ownership before signing an R2 URL.

---

## 9. Acceptance checklist — Milestone 1

- [ ] `ADMIN`, `WORKSHOP_OPERATOR` and `ALLY_POINT` can log in and land on their home.
- [ ] Each role is blocked from the others' route groups.
- [ ] An ally cannot read another library's order even by editing the URL or calling the API directly.
- [ ] Disabled users are rejected after authentication.
- [ ] Password recovery completes end to end.
- [ ] Session persists across refresh and expires correctly.
- [ ] Staging deploy enforces all of the above.

---

## 10. Out of scope (current proposal)

- Public registration, social login, MFA.
- Separate "designer" role (the workshop designer uses `WORKSHOP_OPERATOR`).
- Client (final customer) accounts — the ally registers approvals on their behalf.

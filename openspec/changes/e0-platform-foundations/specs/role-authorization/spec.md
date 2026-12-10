# Role Authorization Specification

## Purpose
Enforce role and library isolation across server routes, handlers/actions, and data access. Authorization is primarily a server/service concern; RLS is defensive only.

## Requirements

### Requirement: Server-Side Role Guards
The system MUST provide server-side guards (`requireAuth`, `requireRole`) used by protected layouts, route handlers, and server actions. Guards MUST resolve identity and profile from the verified session on the server and MUST reject unauthorized access.

#### Scenario: Authorized role access
- GIVEN an authenticated Workshop Operator
- WHEN they access a workshop-protected server resource
- THEN the guard allows the request
- AND the handler executes with the resolved profile

#### Scenario: Unauthorized role access
- GIVEN an authenticated Ally Point
- WHEN they access an admin-only resource
- THEN the system denies access with a forbidden/redirect outcome
- AND no admin mutation or sensitive data is returned

### Requirement: Optimistic Route Protection in Proxy
The system MUST use `src/proxy.ts` for optimistic session-aware redirects and route protection. The proxy MUST NOT perform DB authorization decisions as the primary security boundary.

#### Scenario: Unauthenticated protected route
- GIVEN an unauthenticated request to a protected route
- WHEN `src/proxy.ts` evaluates the request
- THEN it redirects to login

#### Scenario: Authenticated wrong-home navigation
- GIVEN an authenticated Ally Point requesting an admin route
- WHEN `src/proxy.ts` evaluates the route
- THEN it redirects to an allowed location or denies access optimistically
- AND server guards still enforce the final decision

### Requirement: Library-Scoped Data Access
The system MUST scope Ally Point data access to the ally's own `library_id` in service/repository queries. An Ally Point MUST NOT read or mutate orders, receipts, assets, or design records belonging to another library.

#### Scenario: Ally reads own orders
- GIVEN an Ally Point associated with Library A
- WHEN they list orders
- THEN only Library A orders are returned

#### Scenario: Ally attempts cross-library access by ID
- GIVEN an Ally Point associated with Library A and an order belonging to Library B
- WHEN they request or mutate Library B order data by ID
- THEN the service layer denies or not-found-scopes the request
- AND no Library B data is disclosed

### Requirement: Defensive RLS Alignment
The system MUST define RLS policies that mirror service-layer authorization rules for domain tables. RLS MUST be treated as defense-in-depth because TypeORM connects with a server role.

#### Scenario: Direct table access under RLS
- GIVEN RLS policies are applied
- WHEN a non-authorized role context attempts direct table access
- THEN RLS denies disallowed rows/operations according to policy

#### Scenario: Service-layer remains mandatory
- GIVEN TypeORM runtime uses a server connection
- WHEN application code accesses data
- THEN service-layer scoping/guards are still required regardless of RLS presence

## Dependencies and Open Decisions
- No public self-registration; user role/library assignment comes from admin provisioning.
- D7 confirms backend location/alias convention (default assumed: root `backend/` + `@backend/*`).

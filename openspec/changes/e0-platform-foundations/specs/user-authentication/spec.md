# User Authentication Specification

## Purpose
Enable secure email/password authentication for Administrator, Workshop Operator, and Ally Point roles using Supabase Auth and server-managed cookie sessions, including password recovery and disabled-account enforcement.

## Requirements

### Requirement: Credential Sign-In and Sign-Out
The system MUST allow provisioned users to sign in with email and password and sign out securely. Sign-in MUST establish a server-recognized session cookie; sign-out MUST invalidate the local session and redirect to login.

#### Scenario: Successful sign-in
- GIVEN an active provisioned user with valid credentials
- WHEN the user submits the login form
- THEN a session is established
- AND the user is redirected to their role home

#### Scenario: Invalid credentials
- GIVEN a login attempt with invalid email or password
- WHEN the user submits credentials
- THEN authentication fails with a safe error message
- AND no session is created

#### Scenario: Sign-out
- GIVEN an authenticated user
- WHEN the user signs out
- THEN session cookies are cleared/invalidated
- AND protected routes require login again

### Requirement: Cookie Session Refresh and SSR Compatibility
The system MUST use `@supabase/ssr` cookie session handling and refresh session cookies in `src/proxy.ts` (Node runtime). Session-dependent UI MUST be compatible with Next.js 16 async request APIs and `cacheComponents` constraints by avoiding unguarded `cookies()` reads outside approved boundaries.

#### Scenario: Session refresh on navigation
- GIVEN an authenticated user with a refreshable session
- WHEN a request passes through `src/proxy.ts`
- THEN session cookies are refreshed using the supported `getAll/setAll` pattern
- AND the user remains authenticated

#### Scenario: Expired session
- GIVEN an expired or invalid session
- WHEN the user requests a protected page
- THEN the user is redirected to login
- AND no protected data is rendered

### Requirement: Password Recovery
The system MUST provide forgot-password and reset-password flows using Supabase recovery emails/codes. The system MUST allow a user with a valid recovery flow to set a new password and sign in with it.

#### Scenario: Recovery request
- GIVEN a registered user email
- WHEN the user submits forgot-password
- THEN the system requests a recovery email without revealing whether the account is privileged
- AND the flow completes without leaking secrets

#### Scenario: Recovery completion
- GIVEN a valid recovery callback/code
- WHEN the user sets a new password
- THEN the password is updated
- AND the user can authenticate with the new password

### Requirement: Disabled Account Guard
The system MUST block inactive/disabled profiles from using the application even if Supabase Auth credentials exist. The block MUST occur on server-side guarded paths after session/profile resolution.

#### Scenario: Disabled user signs in
- GIVEN a user whose profile is inactive
- WHEN they authenticate successfully with Supabase
- THEN the application denies access
- AND the session is terminated or treated as unauthorized for app access

## Dependencies and Open Decisions
- D4 confirms recovery SMTP/provider for staging delivery reliability.
- D5 determines `cacheComponents` mode; session reads MUST follow the chosen safe pattern.
- User provisioning is admin-driven (no public self-registration), consistent with existing auth design.

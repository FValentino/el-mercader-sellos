# Application Shell Specification

## Purpose
Provide a role-aware, mobile-first application shell that gives each role a clear home and consistent navigation while respecting Next.js 16 caching/session constraints.

## Requirements

### Requirement: Role-Based Route Groups and Homes
The system MUST provide route groups/homes for Admin, Workshop, and Ally Point (orders/account) flows. After authentication, users MUST land on a role-appropriate home.

#### Scenario: Role home routing
- GIVEN an authenticated Admin, Workshop Operator, or Ally Point
- WHEN login completes or they open the app root
- THEN they are routed to their configured home area

#### Scenario: Unknown or missing role profile
- GIVEN an authenticated session without a valid active profile/role mapping
- WHEN the shell resolves navigation
- THEN access is denied safely
- AND the user is directed to login or an error-safe state

### Requirement: Session-Aware Navigation with Suspense Boundaries
The system MUST render session-dependent navigation through server-safe data access patterns compatible with Next.js 16. Any `cookies()`/session-dependent UI MUST be isolated behind `<Suspense>` or equivalent approved pattern so `cacheComponents` mode does not break builds.

#### Scenario: Authenticated shell render
- GIVEN an authenticated user
- WHEN a protected page renders
- THEN the shell shows role-appropriate navigation items
- AND session-dependent sections render within required boundaries

#### Scenario: Build safety under cacheComponents
- GIVEN `cacheComponents` is enabled (or decided per D5)
- WHEN the app is built
- THEN session reads do not cause uncached-data boundary build errors

### Requirement: Mobile-First Base Design System
The system MUST provide base UI primitives and layout tokens for consistent mobile and desktop usage. Core screens in E0 (login, recovery, role homes, placeholder states) MUST be usable on small screens.

#### Scenario: Mobile login usability
- GIVEN a mobile viewport
- WHEN a user opens login or forgot-password
- THEN fields, actions, and feedback are readable and operable without horizontal scrolling

#### Scenario: Desktop shell layout
- GIVEN a desktop viewport
- WHEN a user opens a role home
- THEN navigation and content use consistent spacing and hierarchy

### Requirement: E0 Scope Boundary in Shell
The shell MUST expose only E0-relevant navigation and placeholders for future modules. It MUST NOT expose unfinished Hito 2+ operational workflows as functional actions.

#### Scenario: Ally shell after E0
- GIVEN an Ally Point logs in during E0
- WHEN they view their home
- THEN they see role-appropriate navigation and seeded/placeholder context
- AND no unimplemented order-cancel/rework action is presented as available

## Dependencies and Open Decisions
- D5 controls `cacheComponents` strategy; shell implementation MUST follow the chosen mode.
- Visual design can evolve; E0 requires a consistent base, not final product polish.

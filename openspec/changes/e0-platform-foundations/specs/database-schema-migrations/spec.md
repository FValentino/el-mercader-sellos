# Database Schema and Migrations Specification

## Purpose
Define the full domain schema, migrations, and minimum seed data needed for Hito 2. The model MUST reflect confirmed business rules: GTQ currency, multi-design orders, per-design commission snapshots, one order-level receipt, and shipping credited 100% to workshop.

## Requirements

### Requirement: Migration-Managed Domain Schema
The system MUST define the full domain schema as TypeORM entities plus SQL migrations covering enums, tables, indexes, constraints, defensive RLS policies, and required `auth.users` FK linkage. Migrations MUST run cleanly on local and Supabase environments with `synchronize` disabled.

#### Scenario: Clean migration run
- GIVEN an empty local or Supabase database with required extensions available
- WHEN migrations are executed in order
- THEN all enums, tables, indexes, constraints, and policies are created without manual edits
- AND rerunning migration status shows no pending destructive drift

### Requirement: Multi-Design Order Model
The system MUST model an order as one header with one or more `order_designs`. Each `order_design` MUST store its own design reference/content, quantity, and sale price. Order total MUST equal the sum of (`sale_price * quantity`) across its designs. Currency MUST be `GTQ`.

#### Scenario: Order with multiple designs
- GIVEN an order containing two designs with different sale prices and quantities
- WHEN totals are calculated
- THEN each design keeps its own price and quantity
- AND the order total equals the sum of each design's line total

#### Scenario: Single-design order
- GIVEN an order containing one design
- WHEN the order is stored
- THEN it uses the same `order_designs` structure
- AND no separate legacy single-design price field is required as source of truth

### Requirement: Per-Design Commission Snapshot and Shipping Rule
The system MUST snapshot commission data per design at order creation time using the bookstore commission rate in effect at that moment. Commission amount per design MUST be calculated as `rate% * (sale_price * quantity)`. Shipping MUST be stored separately at order level and MUST be credited 100% to workshop net (excluded from commission base).

#### Scenario: Commission snapshot on creation
- GIVEN a library has commission rate 25% at order creation
- WHEN an order is created with a design line of price 100 GTQ and quantity 2
- THEN the design stores commission rate 25% and commission amount 50 GTQ
- AND later library rate changes do not alter the stored order snapshot

#### Scenario: Shipping excluded from commission
- GIVEN an order with design total 100 GTQ, commission 25 GTQ, and shipping 20 GTQ
- WHEN workshop net is derived
- THEN commission base excludes shipping
- AND shipping is added fully to workshop net

### Requirement: Single Order-Level Receipt and Payment Review
The system MUST store exactly one active payment receipt per order. Payment review/approval status MUST be tracked at order level. The schema MUST support receipt replacement after rejection while preserving auditability.

#### Scenario: Receipt submitted
- GIVEN an order has no approved payment
- WHEN an ally uploads a receipt
- THEN the order has one active receipt record linked to the order
- AND order payment state becomes pending review

#### Scenario: Receipt rejected and replaced
- GIVEN an order receipt was rejected with reason
- WHEN the ally uploads a new receipt
- THEN the new receipt becomes the active review target
- AND prior receipt/review history remains auditable

### Requirement: Order Lifecycle Constraints for Future Rework
The schema MUST prevent ally cancellation after an order is submitted with receipt. The schema MUST NOT hard-block a future operator-coordinated "Rehacer/Modificar" workflow; status/history fields SHALL allow future controlled adjustments.

#### Scenario: Submitted order cancellation attempt
- GIVEN an order submitted with an active receipt
- WHEN an ally cancellation is attempted
- THEN the operation is rejected by domain constraints/service rules supported by schema state

### Requirement: Minimum Seed and Gradual Library Loading
The system MUST provide idempotent seed data for roles/users, one library, one model/template/fonts/settings, and support loading the remaining libraries gradually. Bulk library loading via direct SQL MUST be documented/supported without requiring an admin import UI in E0.

#### Scenario: Fresh environment seed
- GIVEN a migrated empty database
- WHEN the seed process runs
- THEN minimum data required for Hito 2 login and order setup exists
- AND running the seed again does not create duplicate logical records

## Dependencies and Open Decisions
- D3 affects local migration execution path.
- D8 provides initial commission %, and library list.
- Money storage uses `numeric` with explicit rounding rules in implementation (design phase).

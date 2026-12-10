# Database Design — Sistema de Gestión de Sellos

**Status:** Draft for Milestone 1 approval
**Database:** PostgreSQL (Supabase, `us-east-1`)
**Access layer:** TypeORM (single `DataSource` singleton)
**Auth:** Supabase Auth (`auth.users`), application profile in `public.profiles`
**Storage:** Cloudflare R2 (private objects; only R2 keys are stored in Postgres)

> This is the source-of-truth technical document. The Spanish explanation lives in `base-de-datos.es.md`.

---

## 1. Design principles

- **Public schema owns the domain.** Supabase-managed `auth.*` and `storage.*` schemas are never modified by TypeORM migrations.
- **Identity is split.** Supabase Auth owns credentials in `auth.users`; the application owns role, profile and library linkage in `public.profiles` (`profiles.id = auth.users.id`).
- **Snapshot money.** Commission rate, commission base, amounts and net-to-workshop are stored on the order at creation. Changing a library later never rewrites past orders.
- **Immutable approvals.** The approved sketch is a versioned, immutable snapshot with its own preview image.
- **Soft-delete catalogs.** Catalogs, libraries and users are deactivated (`is_active`), never hard-deleted. Orders and money records are never deleted.
- **Private files.** Files live in R2; the DB stores `r2_key` and metadata only. The backend issues signed URLs.
- **One design per order.** An order carries one stamp design plus a `quantity` of identical units.

---

## 2. Entity-relationship overview

```mermaid
erDiagram
    libraries ||--o{ profiles : "has users"
    libraries ||--o{ orders : "creates"
    seal_types ||--o{ seal_models : ""
    seal_shapes ||--o{ seal_models : ""
    seal_measures ||--o{ seal_models : ""
    seal_models ||--o{ design_templates : "has"
    seal_models ||--o{ orders : "selected in"
    fonts ||--o{ design_versions : "preloaded font"
    orders ||--o{ design_versions : "versions"
    orders ||--o{ design_approvals : "approval"
    design_versions ||--o| design_approvals : "approved as"
    orders ||--o{ order_assets : "attachments"
    orders ||--o{ payment_receipts : "payments"
    orders ||--o{ order_status_history : "audit"
    dispatches ||--o{ dispatch_packages : "contains"
    dispatch_packages ||--o{ dispatch_package_orders : "groups"
    orders ||--o{ dispatch_package_orders : ""
    order_assets ||--o{ payment_receipts : "receipt file"
    order_assets ||--o{ design_versions : "dynamic font / preview"
```

---

## 3. Enums

```sql
CREATE TYPE user_role        AS ENUM ('ADMIN', 'WORKSHOP_OPERATOR', 'ALLY_POINT');
CREATE TYPE order_status     AS ENUM (
  'DRAFT',
  'PENDING_PAYMENT',
  'RECEIPT_REJECTED',
  'PAID_IN_PRODUCTION',
  'FINISHED',
  'SHIPPED',
  'CANCELLED'
);
CREATE TYPE asset_kind       AS ENUM (
  'LOGO', 'SAMPLE_PHOTO', 'REFERENCE_PDF', 'DYNAMIC_FONT', 'RECEIPT', 'DESIGN_PREVIEW'
);
CREATE TYPE receipt_status   AS ENUM ('PENDING', 'APPROVED', 'REJECTED');
CREATE TYPE dispatch_day     AS ENUM ('WEDNESDAY', 'FRIDAY');
CREATE TYPE dispatch_status  AS ENUM ('DRAFT', 'CONFIRMED', 'COMPLETED');
```

`DRAFT` and `CANCELLED` are system states; the workshop inbox uses the five business states from the proposal (`PENDING_PAYMENT`, `RECEIPT_REJECTED`, `PAID_IN_PRODUCTION`, `FINISHED`, `SHIPPED`).

---

## 4. Tables

All tables use `id uuid PRIMARY KEY DEFAULT gen_random_uuid()`, `created_at timestamptz NOT NULL DEFAULT now()` and `updated_at timestamptz NOT NULL DEFAULT now()` unless stated otherwise.

### 4.1 `libraries` — Puntos Aliados

| Column | Type | Constraints |
|---|---|---|
| id | uuid | PK |
| name | text | NOT NULL |
| municipality | text | NOT NULL |
| address | text | NULL |
| contact_name | text | NULL |
| contact_phone | text | NULL |
| commission_rate | numeric(5,2) | NOT NULL DEFAULT 0, CHECK 0–100 |
| is_active | boolean | NOT NULL DEFAULT true |

Indexes: `(is_active)`, `(municipality)`.

### 4.2 `profiles` — application users

| Column | Type | Constraints |
|---|---|---|
| id | uuid | PK, REFERENCES auth.users(id) ON DELETE CASCADE |
| email | text | NOT NULL, UNIQUE |
| full_name | text | NOT NULL |
| role | user_role | NOT NULL |
| library_id | uuid | NULL, REFERENCES libraries(id) |
| phone | text | NULL |
| is_active | boolean | NOT NULL DEFAULT true |

Constraint: `role = 'ALLY_POINT'` requires `library_id IS NOT NULL`; other roles require `library_id IS NULL`.

Indexes: `(role)`, `(library_id)`.

### 4.3 Catalog: `seal_types`, `seal_shapes`, `seal_measures`, `seal_models`

`seal_types`: `code` (unique), `name`, `sort_order`, `is_active`.
`seal_shapes`: `code` (unique), `name`, `sort_order`, `is_active`.
`seal_measures`: `width_mm numeric(6,2)`, `height_mm numeric(6,2)`, `label`, `is_active`; `UNIQUE(width_mm, height_mm)`.

`seal_models` — a concrete catalog product:

| Column | Type | Constraints |
|---|---|---|
| id | uuid | PK |
| seal_type_id | uuid | NOT NULL, FK seal_types |
| seal_shape_id | uuid | NOT NULL, FK seal_shapes |
| seal_measure_id | uuid | NOT NULL, FK seal_measures |
| name | text | NOT NULL |
| suggested_price | numeric(12,2) | NULL |
| is_active | boolean | NOT NULL DEFAULT true |

Unique: `(seal_type_id, seal_shape_id, seal_measure_id)`.

### 4.4 `design_templates` — layouts per model

| Column | Type | Constraints |
|---|---|---|
| id | uuid | PK |
| seal_model_id | uuid | NOT NULL, FK seal_models |
| name | text | NOT NULL |
| layout_json | jsonb | NOT NULL — section definitions, constraints, placement |
| has_date_block | boolean | NOT NULL DEFAULT false |
| version | integer | NOT NULL DEFAULT 1 |
| is_active | boolean | NOT NULL DEFAULT true |

Unique: `(seal_model_id, version)`. One active template per model is selected by the application.

`layout_json` shape (documented contract, validated in the service layer):

```json
{
  "canvas": { "widthMm": 38, "heightMm": 38, "shape": "ROUND" },
  "dateBlock": null,
  "sections": [
    { "key": "line1", "label": "Line 1", "maxChars": 24, "align": "center", "y": 0.3, "fontSize": 12, "border": false }
  ]
}
```

For a fechador, `dateBlock` is non-null and the section bounds must not overlap it.

### 4.5 `fonts` — preloaded font catalog

| Column | Type | Constraints |
|---|---|---|
| id | uuid | PK |
| name | text | NOT NULL |
| family | text | NOT NULL |
| r2_key | text | NOT NULL |
| license_type | text | NULL |
| is_preloaded | boolean | NOT NULL DEFAULT true |
| is_active | boolean | NOT NULL DEFAULT true |

### 4.6 `orders`

| Column | Type | Constraints |
|---|---|---|
| id | uuid | PK |
| order_number | text | NOT NULL, UNIQUE (e.g. `ORD-2026-0001`) |
| library_id | uuid | NOT NULL, FK libraries |
| created_by | uuid | NOT NULL, FK profiles |
| status | order_status | NOT NULL DEFAULT 'DRAFT' |
| quantity | integer | NOT NULL DEFAULT 1, CHECK > 0 |
| currency | char(3) | NOT NULL DEFAULT 'GTQ' |
| seal_model_id | uuid | NOT NULL, FK seal_models |
| unit_sale_price | numeric(12,2) | NOT NULL DEFAULT 0 |
| sale_price | numeric(12,2) | NOT NULL DEFAULT 0 — `quantity * unit_sale_price` |
| shipping_amount | numeric(12,2) | NOT NULL DEFAULT 0 |
| shipping_notes | text | NULL |
| commission_rate | numeric(5,2) | NOT NULL DEFAULT 0 — snapshot from library |
| commission_base | numeric(12,2) | NOT NULL DEFAULT 0 — snapshot `= sale_price` |
| commission_amount | numeric(12,2) | NOT NULL DEFAULT 0 — `round(commission_base * rate / 100, 2)` |
| net_to_workshop | numeric(12,2) | NOT NULL DEFAULT 0 — `(commission_base - commission_amount) + shipping_amount` |
| customer_name | text | NULL — final client, for labels |
| notes | text | NULL |
| current_design_version_id | uuid | NULL, FK design_versions |
| approved_design_version_id | uuid | NULL, FK design_versions |
| submitted_at | timestamptz | NULL |
| paid_at | timestamptz | NULL |
| finished_at | timestamptz | NULL |
| finished_by | uuid | NULL, FK profiles |
| shipped_at | timestamptz | NULL |

Indexes: `(status)`, `(library_id)`, `(created_at)`, `(order_number)`.

Commission example (must be covered by tests): sale 100, shipping 20, rate 25 → `commission_amount = 25`, `net_to_workshop = 95`.

### 4.7 `order_assets` — private files

| Column | Type | Constraints |
|---|---|---|
| id | uuid | PK |
| order_id | uuid | NOT NULL, FK orders ON DELETE CASCADE |
| kind | asset_kind | NOT NULL |
| r2_key | text | NOT NULL |
| file_name | text | NULL |
| mime_type | text | NULL |
| size_bytes | bigint | NULL |
| uploaded_by | uuid | NULL, FK profiles |

Index: `(order_id, kind)`.

### 4.8 `design_versions` — immutable sketch snapshots

| Column | Type | Constraints |
|---|---|---|
| id | uuid | PK |
| order_id | uuid | NOT NULL, FK orders |
| version_number | integer | NOT NULL |
| seal_model_id | uuid | NOT NULL, FK seal_models |
| template_id | uuid | NULL, FK design_templates |
| font_id | uuid | NULL, FK fonts |
| dynamic_font_asset_id | uuid | NULL, FK order_assets |
| layout_json | jsonb | NOT NULL — section contents + typography |
| preview_image_key | text | NULL — R2 preview copy |
| created_by | uuid | NOT NULL, FK profiles |
| created_at | timestamptz | NOT NULL DEFAULT now() |

Unique: `(order_id, version_number)`. Versions are append-only; edits create a new version.

### 4.9 `design_approvals`

| Column | Type | Constraints |
|---|---|---|
| id | uuid | PK |
| order_id | uuid | NOT NULL, FK orders |
| design_version_id | uuid | NOT NULL, UNIQUE, FK design_versions |
| approved_by | uuid | NOT NULL, FK profiles (ALLY_POINT user) |
| client_name | text | NOT NULL — final client who authorized |
| approved_at | timestamptz | NOT NULL DEFAULT now() |
| ip_address | inet | NULL |
| user_agent | text | NULL |

An order can only be submitted when `approved_design_version_id = current_design_version_id`.

### 4.10 `payment_receipts`

| Column | Type | Constraints |
|---|---|---|
| id | uuid | PK |
| order_id | uuid | NOT NULL, FK orders |
| asset_id | uuid | NOT NULL, FK order_assets (kind = RECEIPT) |
| amount | numeric(12,2) | NULL |
| status | receipt_status | NOT NULL DEFAULT 'PENDING' |
| rejection_reason | text | NULL |
| submitted_by | uuid | NOT NULL, FK profiles |
| submitted_at | timestamptz | NOT NULL DEFAULT now() |
| reviewed_by | uuid | NULL, FK profiles |
| reviewed_at | timestamptz | NULL |

Index: `(order_id, status)`. Rejected receipts stay for audit; a new receipt row is created on re-upload.

### 4.11 `dispatches`, `dispatch_packages`, `dispatch_package_orders`

`dispatches`:

| Column | Type | Constraints |
|---|---|---|
| id | uuid | PK |
| dispatch_day | dispatch_day | NOT NULL |
| scheduled_date | date | NOT NULL |
| cutoff_at | timestamptz | NOT NULL |
| status | dispatch_status | NOT NULL DEFAULT 'DRAFT' |
| route_sheet_key | text | NULL — R2 PDF |
| created_by | uuid | NOT NULL, FK profiles |

`dispatch_packages`:

| Column | Type | Constraints |
|---|---|---|
| id | uuid | PK |
| dispatch_id | uuid | NOT NULL, FK dispatches |
| library_id | uuid | NOT NULL, FK libraries |
| library_name_snapshot | text | NOT NULL |
| municipality_snapshot | text | NOT NULL |
| guide_number | text | NULL |
| package_label | text | NULL |

`dispatch_package_orders`: `package_id uuid FK dispatch_packages`, `order_id uuid UNIQUE FK orders`, PK `(package_id, order_id)`. An order belongs to at most one package.

Registering the guide on a package moves its orders to `SHIPPED`.

### 4.12 `order_status_history`

| Column | Type | Constraints |
|---|---|---|
| id | uuid | PK |
| order_id | uuid | NOT NULL, FK orders |
| from_status | order_status | NULL |
| to_status | order_status | NOT NULL |
| changed_by | uuid | NULL, FK profiles |
| note | text | NULL |
| created_at | timestamptz | NOT NULL DEFAULT now() |

Index: `(order_id, created_at)`.

### 4.13 `app_settings`

| Column | Type | Constraints |
|---|---|---|
| key | text | PK |
| value | jsonb | NOT NULL |
| description | text | NULL |
| updated_by | uuid | NULL, FK profiles |
| updated_at | timestamptz | NOT NULL DEFAULT now() |

Seeded keys: `currency`, `default_commission_rate`, `dispatch.wednesday_cutoff`, `dispatch.friday_cutoff`.

---

## 5. Relationships summary

- `libraries` 1–N `profiles` (ally users) and 1–N `orders`.
- `seal_models` 1–N `design_templates`, 1–N `orders`.
- `orders` 1–N `design_versions`, 1–1 current / 1–1 approved, 1–N `design_approvals`, 1–N `order_assets`, 1–N `payment_receipts`, 1–N `order_status_history`.
- `orders` N–M `dispatch_packages` through `dispatch_package_orders`.
- `order_assets` 1–N `payment_receipts`; 0–N `design_versions` (dynamic font / preview).

---

## 6. Authorization and RLS

- All reads/writes go through **Next.js backend services** using the single TypeORM `DataSource`. The browser never queries Postgres directly.
- **Primary authorization is enforced in the service layer** (see `login-autenticacion.md`): every query is scoped by `library_id` for `ALLY_POINT`; operator/admin scopes are explicit.
- **RLS is enabled as defense-in-depth** on all domain tables. Policies mirror the service rules:
  - `ALLY_POINT`: `SELECT/INSERT` only where `orders.library_id = profiles.library_id`; no access to other libraries' `profiles`, `payment_receipts` or `order_assets`.
  - `WORKSHOP_OPERATOR`: read all orders/assets; update order status, payments, production and shipments; no user/catalog/settings writes.
  - `ADMIN`: full access.
- Because TypeORM connects with a server role, app-level checks are mandatory and must be covered by tests (S8.1/S8.3). RLS protects against accidental direct-client access.

---

## 7. TypeORM notes

- Exactly **one** `DataSource` instance exported from the shared infrastructure module (project standard). Repositories import it; they never create connections.
- **Vercel serverless + Supabase:** connect through the Supavisor pooler. Use the transaction-mode port for short-lived functions; keep `synchronize: false` always.
- Run migrations in CI/local, never at runtime.
- Map enums to Postgres enum types; use `numeric` with `transformer` to `string` (or `decimal.js`) to avoid floating-point drift on money.
- `timestamptz` everywhere; render in `America/Guatemala`.
- Never expose TypeORM entities outside the persistence layer; map to DTOs.

---

## 8. Indexes and performance

- Hot queries: order inbox by `status` + `created_at`; orders by `library_id`; assets by `order_id, kind`; receipts by `order_id, status`.
- Partial index for open work: `CREATE INDEX ON orders (status) WHERE status IN ('PENDING_PAYMENT','RECEIPT_REJECTED','PAID_IN_PRODUCTION','FINISHED');`
- Full-text search on `customer_name`/`order_number` is optional, not in the current scope.

---

## 9. Open decisions

1. **Currency:** default `GTQ`; confirm with the client.
2. **Order shape:** one design + `quantity` (assumed). Multi-design orders would be a scope change.
3. **Date block geometry** for each fechador model comes from the client's templates.
4. **Commission rounding:** single `round(...,2)` at the order snapshot point.

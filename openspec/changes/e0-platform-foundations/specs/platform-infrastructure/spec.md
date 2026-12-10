# Platform Infrastructure Specification

## Purpose
Provide the foundational deployment, environment, and singleton infrastructure required for the platform to run safely on staging and support later feature slices. This capability covers Supabase/Vercel/R2 provisioning wiring, environment validation, shared singletons, and a health signal.

## Requirements

### Requirement: Environment and Region Configuration
The system MUST define and validate required environment variables for Supabase, database connectivity, and R2 at startup/config load. The system MUST fail fast with a clear configuration error when a required variable is missing or malformed. Region targets MUST be configurable to `us-east-1` (Supabase), `iad1` (Vercel), and `enam` (R2) per deployment configuration.

#### Scenario: Valid staging configuration
- GIVEN all required Supabase, DB, and R2 environment variables are set for staging
- WHEN the application starts
- THEN configuration loads successfully
- AND no secret value is exposed to client bundles

#### Scenario: Missing required variable
- GIVEN `DATABASE_URL` or an R2 credential is missing
- WHEN the application initializes infrastructure configuration
- THEN initialization fails with an explicit configuration error identifying the missing key category

### Requirement: TypeORM DataSource Singleton
The system MUST expose a single TypeORM `DataSource` instance from `backend/shared/infrastructure/database/`. Only infrastructure modules MAY instantiate the `DataSource`; controllers, services, and repositories MUST consume the shared instance. The runtime MUST reuse one connection lifecycle per process and MUST NOT create a `DataSource` per request.

#### Scenario: Repeated repository access
- GIVEN the application has initialized the shared `DataSource`
- WHEN multiple requests resolve repositories
- THEN each request uses the same `DataSource` instance
- AND no additional `DataSource` initialization occurs per request

#### Scenario: Forbidden direct instantiation pattern
- GIVEN a feature service or controller needs database access
- WHEN it requests persistence access
- THEN it obtains it through infrastructure-provided repositories/DataSource accessors
- AND it does not construct a new `DataSource`

### Requirement: R2 Client Singleton and Signed URL Capability
The system MUST expose a single R2 S3-compatible client from `backend/shared/infrastructure/storage/`. The infrastructure MUST provide helpers to generate signed upload and signed download URLs for private objects. R2 objects MUST NOT be publicly accessible.

#### Scenario: Generate signed upload URL
- GIVEN valid R2 credentials and a target object key
- WHEN the storage helper generates an upload URL
- THEN it returns a time-limited signed URL for PUT access
- AND the object key remains private (no public URL)

#### Scenario: Generate signed download URL
- GIVEN a private object exists in R2
- WHEN an authorized server flow requests a download URL
- THEN the helper returns a time-limited signed GET URL

### Requirement: Deployment and Health Verification
The system MUST provide a staging deployment wired to DB and R2 and expose a healthcheck that verifies basic app liveness and infrastructure wiring status without leaking secrets.

#### Scenario: Staging healthcheck
- GIVEN the staging deployment is running with valid env configuration
- WHEN an operator calls the health endpoint
- THEN the endpoint returns a success status
- AND the response indicates DB and storage wiring are reachable or reports a safe error state

## Dependencies and Open Decisions
- Depends on provider credentials/regions (D8) and remote/tracker setup (D9).
- Migration execution connection strategy depends on D3 (Supabase CLI local stack vs Docker Postgres + hosted dev auth).

# Technical Validation Spike Specification

## Purpose
Prove that the selected stack works in the real Vercel runtime before Hito 2 feature work: Next.js 16 + TypeORM + Supabase (pooler/direct strategy) + R2 signed URLs.

## Requirements

### Requirement: Vercel Runtime DB Connectivity
The system MUST demonstrate a successful database operation from a Vercel-deployed Next.js runtime using the configured Supabase connection strategy. The proof MUST confirm `DataSource` singleton behavior is safe for serverless execution constraints.

#### Scenario: Staging DB smoke check
- GIVEN staging is deployed on Vercel with valid DB env vars
- WHEN the spike endpoint/action executes a simple DB read/write-safe check
- THEN it completes successfully
- AND the result confirms connectivity through the configured pooler/runtime path

### Requirement: R2 Signed URL End-to-End Proof
The system MUST demonstrate generation and use of R2 signed PUT and GET URLs from the Vercel staging environment. The proof MUST avoid public bucket/object access.

#### Scenario: Signed upload and download
- GIVEN valid R2 credentials in staging
- WHEN the spike generates a signed PUT URL and a signed GET URL for a test object
- THEN an authorized client can upload via the PUT URL and retrieve via the GET URL
- AND direct public access is not required

### Requirement: Next.js 16 Compatibility Evidence
The spike MUST validate the Next.js 16 constraints relevant to E0: `src/proxy.ts` convention, async request APIs, and the selected `cacheComponents` mode.

#### Scenario: Build and deploy under selected mode
- GIVEN the E0 codebase with selected `cacheComponents` mode
- WHEN `pnpm run lint`, `pnpm exec tsc --noEmit`, and build run
- THEN they pass
- AND staging deploy boots without runtime errors caused by prohibited request API usage

### Requirement: Spike Runbook
The system MUST include a concise runbook documenting how to execute and verify the spike (env vars, commands, endpoints, expected evidence, cleanup).

#### Scenario: Operator reruns spike
- GIVEN a developer with staging access
- WHEN they follow the runbook
- THEN they can reproduce the DB and R2 proof
- AND they can capture evidence for milestone acceptance

## Dependencies and Open Decisions
- D3/D4/D5/D6/D7/D8/D9 may affect exact execution path; unresolved items MUST be recorded in the runbook/evidence.
- D9 (GitHub remote + tracker branch) is required before chained PR delivery but does not block local spike design.

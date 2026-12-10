This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

## E0 Platform Foundations (local setup)

This repository is in SDD `e0-platform-foundations` (Phase 1 foundations). Use `pnpm` only.

### Environment

1. Copy `.env.example` to `.env.local` (or `.env`) and fill real values.
2. Never commit secrets. `.env*` is ignored; `.env.example` is the only committed env file.
3. Required server vars are validated by `backend/shared/infrastructure/env/env.ts` and fail fast with safe key-name errors.

Key assumptions:
- `DATABASE_URL` is the runtime connection string (Supabase Supavisor transaction pooler for app runtime).
- `DATABASE_DIRECT_URL` is the direct/session connection string for migrations (never transaction pooler).
- R2 is private and S3-compatible; access is through signed URLs only (`backend/shared/infrastructure/storage/r2-client.ts`).
- TypeORM uses a single process-level `DataSource` singleton (`backend/shared/infrastructure/database/data-source.ts`) with `synchronize: false`.

### Health check

`GET /api/health` reports config/singleton wiring status without exposing secrets. It does not run live DB/R2 network probes in this phase.

### Open decisions / blockers (do not hardcode)

- **D3 (local DB path):** choose Supabase CLI local stack vs Docker Postgres + hosted dev auth before Phase 2 migrations.
- **D4 (SMTP/recovery):** configure staging SMTP provider for Supabase Auth password recovery before Phase 5 verification.
- **D9 (remote/tracker):** GitHub remote and `feature/e0-platform-foundations` tracker branch are not configured in this workspace yet; PR creation/push is blocked until remote exists.
- **D8 (credentials):** real Supabase/R2/Vercel credentials and business seed values (commission %, library list) are required for staging proof.

### Verification (Phase 1)

```bash
pnpm run lint
pnpm exec tsc --noEmit
```

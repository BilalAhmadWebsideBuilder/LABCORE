# LabCore

LabCore is a tenant-scoped laboratory operations application built with Next.js 16 and Supabase. It includes patient registration, test and sample workflows, billing, reports, scheduling, inventory, staff permissions, a patient portal, and audit logging. The existing teal-ring pulse logo, LabCore wordmark, and blue gradient visual identity are kept in the project.

Do not use real patient information until the system has been configured, tested, and independently reviewed for your clinical and privacy requirements.

## Requirements

- Node.js 20 or newer
- A Supabase project for deployed use
- Embedded PostgreSQL and Node package dependencies for keyless SQL verification

## Supabase connection

Later, copy `.env.example` to `.env.local` and set:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` (or the publishable key supported by this deployment)
- `SUPABASE_SERVICE_ROLE_KEY` for server-only demo/administration actions

Never place `SUPABASE_SERVICE_ROLE_KEY` in a browser variable or commit `.env.local`.

## Install and run

1. Install dependencies with `npm ci`.
2. Copy `.env.example` to `.env.local` and fill in the client-side Supabase URL and publishable/anon key. Keep `.env.local` private.
3. Apply the database migrations to the intended Supabase project in the order below. Do not apply migrations that are already recorded as applied.
4. For a development database only, apply `supabase/seed.sql`. It contains demo labs, tests, and fictional patients; never run it in production.
5. Start the app with `npm run dev`, then open `http://localhost:3000/login`.

The application environment reads `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (or `NEXT_PUBLIC_SUPABASE_ANON_KEY`). Never put a service-role key in a `NEXT_PUBLIC_*` variable or browser code.

## Database migration order

Apply migrations in this exact order for a fresh database:

1. `supabase/migrations/202611230001_labcore.sql`
2. `supabase/migrations/202611230002_core_workflows.sql`
3. `supabase/migrations/202611250003_platform_developer.sql`
4. `supabase/migrations/202611250004_patient_account_policy_privilege.sql`
5. `supabase/migrations/202611260005_patient_registration.sql`
6. `supabase/migrations/202611260006_workspace_access_and_modules.sql`
7. `supabase/migrations/202611260007_catalog_and_audit_workflows.sql`
8. `supabase/migrations/202611260008_operational_workflows.sql`
9. `supabase/migrations/202611260009_appointments_and_scheduling.sql`
10. `supabase/migrations/202611260010_resource_staff_scheduling.sql`
11. `supabase/migrations/202611260011_print_documents.sql`
12. `supabase/migrations/202611260012_reagent_stock_movements.sql`
13. `supabase/migrations/202611260013_patient_portal_signin.sql`
14. `supabase/migrations/202611260014_report_upload_scanning.sql`
15. `supabase/migrations/202611260015_retention_and_maintenance.sql`
16. `supabase/migrations/202611260016_lab_onboarding.sql`
17. `supabase/migrations/202611260017_fix_trash_union.sql`

See [`docs/DATABASE.md`](./docs/DATABASE.md) for migration notes, administrator setup, and the schema smoke test. Use synthetic data only in development and test projects.

## Deploy the three Edge Functions

Deploy functions from the repository root with the Supabase CLI. Set secrets in Supabase Function Secrets; do not commit them or copy them into the browser environment.

### Staff invitations

Deploy `supabase/functions/invite-lab-staff` with `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, and `APP_ORIGIN`. Configure Supabase Auth email/SMTP and the app redirect URL before sending invitations.

### Scanned report uploads

Deploy `supabase/functions/scan-report-upload` with the Supabase URL, anon key, service-role key, `APP_ORIGIN`, `MALWARE_SCANNER_URL`, and `MALWARE_SCANNER_API_KEY`. The scanner must be a trusted HTTPS service. Uploads fail closed until it returns a clean verdict.

### Retention cleanup

Deploy `supabase/functions/retention-cleanup` with `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, and a high-entropy `RETENTION_JOB_SECRET`. Schedule a daily POST to `/functions/v1/retention-cleanup` with that secret in the `x-retention-job-secret` header. The function disables JWT verification in `supabase/config.toml` because this separate secret authenticates the scheduler; protect and rotate it like a credential.

## Backups and retention

Enable the automatic database backups and point-in-time recovery options available for your Supabase plan in the project dashboard. Record the backup frequency and recovery window, store permitted exports encrypted and access-restricted, and test a restore in a separate project.

The retention policy and cleanup are not a clinical-record deletion system. The scheduled job only expires old slot holds and removes sufficiently expired portal-token records; it honors legal holds and does not delete patient, report, invoice, or audit records. Have qualified privacy/legal staff approve any future clinical-data retention or deletion workflow.

## Tests and checks

Node-only SQL verification does not require Docker or hosted Supabase credentials:

- `npm run db:migrate`
- `npm test`

The embedded PostgreSQL harness applies every migration and runs plain-SQL assertions. Existing pgTAP files remain available for an owner's hosted Supabase test project.

Run application checks with:

- `npm run lint`
- `npm run typecheck`
- `npm run build`

## Keyless UI preview

Set `LABCORE_PREVIEW=true` only in `.env.local`, then run `npm run dev`. Open preview URLs such as:

- `http://localhost:3000/preview/dashboard?role=admin&theme=light&text=normal`
- `http://localhost:3000/preview/test-billing?role=receptionist&theme=dark&text=large`

The preview is guarded by `NODE_ENV` and `LABCORE_PREVIEW`; it returns 404 in production builds or when the flag is unset. Generate screenshot sets with `npm run preview:screenshots`.

## Local prototype parity audit

The parity harness compares the HTML prototype with the application using synthetic accounts and a local Supabase stack only. Start Supabase with `npx supabase start`, then create or refresh the local fake accounts with `npm run seed:accounts --prefix parity`. Their credentials are kept in the ignored `parity/accounts.local.json`; never commit or share that file.

Run `npm run capture:prototype --prefix parity`, `npm run capture:prototype:modals --prefix parity`, and `npm run capture:app --prefix parity`, then generate `parity/report.md` and `parity/report.json` with `npm run compare --prefix parity`. The app capture rejects non-loopback app and Supabase URLs. To verify only the lab-admin stock-alert interaction, set `PARITY_CAPTURE_ROLES=lab_admin` and `PARITY_CAPTURE_INTERACTIONS_ONLY=1` before running the app capture.

## Setup still required

- Configure Supabase Auth email delivery and deploy the invitation function.
- Configure and deploy a trusted malware scanner before enabling report uploads.
- Provision/activate patient accounts through the administrator workflow.
- Configure the trusted retention scheduler, managed backups, and a restore drill.
- Complete authenticated integration tests and an independent clinical/security review before production use.

## Dev-only superadmin seed

For local/dev testing only, set `LABCORE_ALLOW_DEV_SEED=true` and `DEV_SUPERADMIN_PASSWORD` in `.env.local` and run `npm run seed:dev-superadmin`.
Delete or rotate this account before the first real customer; production Developer accounts need a strong unique password and MFA.

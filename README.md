# LabCore

LabCore is an open-source, tenant-scoped laboratory operations application built with Next.js 16 and Supabase. One installation can serve multiple labs, with each lab's data kept separate. It includes patient registration, test and sample workflows, billing, reports, scheduling, inventory, staff permissions, a patient portal, and audit logging.

> **Status:** Under active development. Review security and test thoroughly before using it with real patient information.

## Features

- Multi-lab support with tenant-scoped data
- Secure sign-in and role-based access
- Per-page and per-module permissions
- Patient registration and records
- Test catalog, sample processing, and workflow tracking
- Test billing with search, department filters, and cart
- Reports, dashboard analytics, and audit logging
- Receipt templates and lab branding
- Scheduling, inventory, and reagent stock management
- Patient portal for a patient's own information and published reports

## User roles

| Role | Access |
|---|---|
| Developer (Super Admin) | Creates labs and manages platform-level lab identity |
| Lab Admin | Manages one lab, its setup, staff, and permissions |
| Staff / Doctors | Access pages and modules granted to them |
| Patients | Access their own patient portal information and published reports |

## Tech stack

- [Next.js 16](https://nextjs.org/) App Router
- [Supabase](https://supabase.com/) database, authentication, and Edge Functions
- React 19

## Requirements

- Node.js 20 or newer
- A Supabase project for deployed use
- Embedded PostgreSQL and Node package dependencies for keyless SQL verification

## Getting started

1. Install dependencies with `npm ci`.
2. Copy `.env.example` to `.env.local` and configure only the values needed for your setup.
3. Apply the database migrations to the intended Supabase project in lexicographic filename order. Do not apply migrations already recorded as applied.
4. For a development database only, apply `supabase/seed.sql`. It contains demo labs, tests, and fictional patients; never run it in production.
5. Start the app with `npm run dev`, then open `http://localhost:3000/login`.

## Supabase environment

The application reads `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (or `NEXT_PUBLIC_SUPABASE_ANON_KEY`).

Use `SUPABASE_SERVICE_ROLE_KEY` only when server-only demo/administration actions or Edge Functions need it. Never place it in a `NEXT_PUBLIC_*` variable or browser code. Keep real credentials in `.env.local` or the hosting provider's secret store; never commit them.

## Database migrations

For a fresh database, apply every `.sql` file in `supabase/migrations/` in lexicographic filename order. The repository currently contains migrations through `202612100033_demo_data_rpc.sql`. Do not reapply migrations already recorded as applied.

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

## Contributing

Contributions are welcome. See [CONTRIBUTING.md](./CONTRIBUTING.md) for local setup, development guidance, and checks. Please open an issue for bugs or ideas.

## Security

Please report vulnerabilities privately using GitHub's private vulnerability reporting or security-advisory feature when available. Do not include real patient information or credentials in issues, screenshots, or commits. See [SECURITY.md](./SECURITY.md).

## License

Released under the MIT License. See [LICENSE](./LICENSE).

## Setup still required

- Configure Supabase Auth email delivery and deploy the invitation function.
- Configure and deploy a trusted malware scanner before enabling report uploads.
- Provision/activate patient accounts through the administrator workflow.
- Configure the trusted retention scheduler, managed backups, and a restore drill.
- Complete authenticated integration tests and an independent clinical/security review before production use.

## Dev-only superadmin seed

For local/dev testing only, set `LABCORE_ALLOW_DEV_SEED=true` and `DEV_SUPERADMIN_PASSWORD` in `.env.local` and run `npm run seed:dev-superadmin`.

Delete or rotate this account before the first real customer; production Developer accounts need a strong unique password and MFA.

## Author

**Bilal Ahmad**

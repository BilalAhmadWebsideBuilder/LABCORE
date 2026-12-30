# LabCore Production & Completion Report

## 1. What Changed
- **Phase 10 Logo Palette (`src/app/globals.css`)**: Updated CSS color variables and hardcoded theme accents to the logo palette: navy (`#081b3d`, `#0d2966`, `#13368f`), teal (`#25c6bc`, `#0d9ab4`), and mint (`#a7f3d0`) for both light and dark themes. Used `#0d9ab4` for light-mode `--pri` so button/text contrast meets WCAG AA.
- **Demo Mode Gating (`src/app/(public)/login/page.tsx`)**: Gated the demo account quick-fill buttons behind `process.env.NODE_ENV !== "production" && process.env.NEXT_PUBLIC_DEMO_MODE === "true"` and removed the hardcoded `"demo123"` password from client UI state.
- **Security Headers (`next.config.ts`)**: Added `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: DENY`, and `Content-Security-Policy: frame-ancestors 'none'`.
- **Dev-only Superadmin Seed (`scripts/seed-dev-superadmin.mjs`, `package.json`, `README.md`)**:
  - Creates/updates `contact-001@example.invalid` via `supabase.auth.admin.createUser` / `updateUserById` with `email_confirm: true` using `DEV_SUPERADMIN_PASSWORD` from `.env.local` (never hard-coded or logged).
  - Assigns platform developer role in `public.platform_developers` and `public.profiles` without adding any lab `memberships` or weakening RLS.
  - Enforces safety guards: refuses unless `LABCORE_ALLOW_DEV_SEED=true`, refuses when `NODE_ENV=production` or `VERCEL_ENV=production`, and refuses production Supabase URLs.
  - Added `npm run seed:dev-superadmin` and the production rotation/MFA warning in `README.md`.

## 2. Security Verification
- **Lab admin creation (`create_lab_with_admin` in `supabase/migrations/202611260016_lab_onboarding.sql`)** — *SEEN IN CODE ONLY*: `SECURITY DEFINER` RPC checks `auth.uid() is null OR NOT is_platform_developer()` (`42501`), looks up an existing `auth.users` account by email, and inserts `labs`, `lab_settings`, `profiles`, `memberships`, and `page_grants`. It does not use the service-role key and does not create new auth users directly.
- **Staff invitation (`supabase/functions/invite-lab-staff/index.ts`)** — *SEEN IN CODE ONLY*: Validates caller JWT with the anon client, verifies `has_lab_permission(labId, 'staff.manage')` and `'roles.manage'`, and checks `has_lab_page_access(labId, page)` for every requested page (returning 403 if the caller lacks a page) before using `SUPABASE_SERVICE_ROLE_KEY` for `auth.admin.inviteUserByEmail` and calling `assign_invited_member`.
- **Server-side page-grant enforcement (`set_staff_access` in `supabase/migrations/202611260008_operational_workflows.sql`)** — *SEEN IN CODE ONLY*: `SECURITY DEFINER` function checks `staff.manage` and `roles.manage` and raises `42501` if any requested `page_key` fails `has_lab_page_access(p_lab_id, page_key)`.
- **Developer isolation (`supabase/migrations/202611250003_platform_developer.sql` + live local test)** — *VERIFIED BY RUNNING*:
  - `npm test` (`npx supabase test db`): `Files=2, Tests=15, Result: PASS` (`schema_smoke.sql` and `tenant-isolation.test.sql`).
  - Signed in as seeded `contact-001@example.invalid` against local Supabase (`http://127.0.0.1:54321`): `is_platform_developer()` returned `true`, `labs` returned `2 rows`, `memberships` returned `0 rows`, and `patients`, `reports`, `invoices` each returned `0 rows`.
  - Route guards in `src/app/(platform)/platform/page.tsx` (`requirePlatformDeveloper()`) and `src/app/(lab)/lab/patients/page.tsx` (`requireMembership(...)`) *SEEN IN CODE*.

## 3. Go-Live Checklist Status
| Checklist Item | Status | Evidence / Action Required |
|---|---|---|
| No demo data/passwords in production | SEEN IN CODE | `login/page.tsx` gates demo buttons to `NODE_ENV !== "production" && NEXT_PUBLIC_DEMO_MODE === "true"`. |
| RLS on every table/bucket & tenant isolation | VERIFIED (Local DB) / NEEDS DEPLOYMENT | `npm test` (15 pgTAP tests) + Developer RLS query passed on local Supabase. Must push migrations to staging/prod and run Supabase Security Advisor. |
| Service-role key only in server/Edge Functions | SEEN IN CODE | Verified in `invite-lab-staff` and `scripts/seed-dev-superadmin.mjs`; `.env.*` gitignored. |
| Backups/PITR & restore drill (`docs/RESTORE.md`) | NEEDS DEPLOYMENT | Enable PITR/backups in Supabase dashboard and test restore into staging. |
| Auth settings (sign-up off, SMTP, MFA, URLs) | NEEDS DEPLOYMENT | Configure in Supabase Auth dashboard for staging/production. |
| Atomic RPCs & immutable published reports | SEEN IN CODE / NEEDS DEPLOYMENT | Implemented in migrations; apply all migrations through `202611300018_estimated_profit_rpc.sql`. |
| Public report links (`/r/:token`) | SEEN IN CODE | Tokenized routes exist; rate-limiting & expiry depend on deployed Edge/DB config. |
| Security headers & CI | PARTIAL | Security headers added to `next.config.ts`; GitHub Actions CI workflow not yet added. |
| Legal (Terms, Privacy, DPA) | NEEDS REVIEW | Must be drafted and reviewed by qualified legal counsel before launch. |
| Visual browser parity check | NOT RUN | Browser screenshot comparison against `parity/labcore-workspace-v3.html` across all roles/themes was not run in this environment. |

# LabCore Implementation Progress

## Evidence-based repair follow-up

## Keyless completion evidence

- Embedded PostgreSQL harness: `npm run db:migrate` and `npm test` pass all migrations and plain-SQL assertions.
- Preview route: 420 screenshots exist under `parity/out/`; billing preview rerun was verified across 28 role/theme/viewport combinations.
- Production guard: with `LABCORE_PREVIEW` unset, `/preview/dashboard` returned HTTP 404.
- Hosted Supabase and authenticated browser checks remain owner-deployment gaps, not runnable keyless gaps.

The phase checklist below is pre-existing project documentation, not evidence that screenshot acceptance checks passed. The current branch contains billing, sample-board, financial-summary, receipt-settings, reagent and dashboard/analytics changes. No authenticated screenshots or database verification are available.

| Finding | Current status | Evidence from this pass |
|---|---|---|
| B1 | SEEN IN CODE ONLY | Desktop checkout now has its own viewport-bounded scroll; mobile resets it to normal flow. No authenticated screenshot. |
| B2 | SEEN IN CODE ONLY | Cart has quantity controls and separated price/quantity/remove columns; quantity-aware invoicing is implemented in the new RPC migration but has not been applied or exercised. No screenshot. |
| B3 | SEEN IN CODE ONLY | Billing starts with 20 patient choices and uses debounced server-side search; inline registration captures DOB, gender, email, address, category, referring doctor and clinical notes in the atomic billing migration. No database/browser verification. |
| B4 | PARTIAL | Department headings, Add to Cart labels, quantity controls, discount checks, payment status, and thermal/A4 receipt templates are in code. Receipt settings are not wired into receipt-format authorization; the RPC has not run. |
| B5 | PARTIAL | Billing reads `services.sample_type` and actual turnaround data. The migration is unapplied and catalog records are not verified. |
| B6 | NOT VERIFIED | Search/filter controls remain; mobile and full-width control appearance were not visually checked. |
| B7 | PARTIAL | The supplied 43-test/14-patient demo data module is copied and wired into the tagged demo loader; migration, load, invoice and removal checks remain blocked. |
| N1-N5 | SEEN IN CODE ONLY | Financial summary is shared across dashboard, analytics, patients and invoice history. Today’s collection is separate from range revenue; currency/date formatting and a focused SQL test are present. DB and cross-screen assertions are blocked. |
| S1-S4 | SEEN IN CODE ONLY | Compact sample cards, filters, assignment/rejection UI and forward workflow are implemented with migration 022. DB and visual checks are blocked. |
| I1-I4 | SEEN IN CODE ONLY | Read-only identity UI, LabCore fallback, three receipt previews/settings, direct-update RLS policy, trigger and developer-only logo RPC are implemented across migrations 025/027. Not applied or browser-verified. |
| D1-D4 | PARTIAL | Dashboard has a four-column desktop stat grid and recent invoice table sizing; the three charts moved to Analytics with a pipeline RPC. Demo stock data is not connected and screenshots are blocked. |
| U1-U3 | SEEN IN CODE ONLY | The supplied permission model is integrated as a UI matrix source and migration 030 adds per-user overrides; staff email/status and role labels are extended. Enforcement/screenshot checks remain blocked. |
| R1 | SEEN IN CODE ONLY | Opening quantity and receive/adjust actions are implemented with migration 024. DB/browser verification is blocked. |
| P1-P2 | SEEN IN CODE ONLY | Patient demo badges, balances, invoice dates and payment UI are present; full live profile/invoice interaction remains blocked. |
| X1 | SEEN IN CODE ONLY | Removed shared “Laboratory workspace”/section eyebrow text and the header subtitle; no screenshot. |
| X2 | SEEN IN CODE ONLY | Added shared card padding; no visual verification. |
| X3 | SEEN IN CODE ONLY | Replaced developer/demo-oriented Help content with customer-facing workflow and support guidance; no screenshot. |
| X4 | SEEN IN CODE ONLY | Bell queries stock, pending sample, report and print-request counts only when the corresponding permission is held. No authenticated check. |
| X5 | NOT DONE | Sidebar footer still needs visual inspection. |
| X6 | SEEN IN CODE ONLY | Added a title to the workspace loading state; no screenshot. |
| Sample status runtime error | SEEN IN CODE ONLY | The route maps the RPC's `sample_status`; the component also displays `Unknown status` rather than throwing if the value is absent. TypeScript/build pass, but authenticated sample-route verification remains unavailable. |

Validation:

- `npm run lint` — passed, 0 errors and 6 warnings (4 unused action-state parameters; 2 `<img>` optimization warnings).
- `npm run typecheck` — passed in the final verification run.
- `npm run build` — passed in the final verification run with `LABCORE_PREVIEW` unset.
- `npm test` — passed; embedded PostgreSQL migration and plain-SQL assertions complete.
- `npm run db:migrate` — passed; all migrations 202611230001 through 202612100033 applied.
- Preview screenshots — 420 images generated under `parity/out/`; 28 Test Billing captures regenerated after preview redirect fix.
- Production preview guard — `/preview/dashboard` returned HTTP 404 with the preview flag unset.
- `npm test` — blocked: local PostgreSQL connection to `127.0.0.1:54322` refused. `npx supabase status` and `docker ps` report Docker Desktop Linux engine pipe missing. No hosted database was used.
- `npx supabase status` — blocked: Docker named pipe `//./pipe/dockerDesktopLinuxEngine` was not found.
- Browser visual/functional checks — not completed; authenticated screenshots and the billing acceptance flow remain unverified.
- Database migration/RPC checks — not run; migrations 021–027 are unverified and unapplied.

## Phases Overview

| Phase | Description | Status | Verification |
|---|---|---|---|
| Phase 0 | Inventory & Visual Gap Analysis | NOT REVALIDATED | No full route-by-route comparison in this pass |
| Phase 1 | Design Tokens, Fonts & Layout Shell | NOT REVALIDATED | No visual screenshot comparison in this pass |
| Phase 2 | Login Page (Hero, Animations, Demo Gating) | NOT REVALIDATED | No visual screenshot comparison in this pass |
| Phase 3 | Dashboard (Stats, Quick Actions, Charts, Pipeline, Stock Alerts) | NOT REVALIDATED | Known data/layout findings remain |
| Phase 4 | Shared List Pattern & Master-Data Pages (Tests, Depts, Doctors, Stock, Expenses) | NOT REVALIDATED | No route-by-route review in this pass |
| Phase 5 | Test Billing (Catalog Grid, Sticky Cart, Atomic RPC, Receipts) | PARTIAL | UI/action code + lint/typecheck/build; supplied receipt templates are integrated. Migration execution, Receipt Settings integration, screenshots and acceptance flow remain unverified |
| Phase 6 | Patients, Samples & Reports (Split-pane, Kanban, Report Verification) | NOT REVALIDATED | Build passed; runtime and visual behavior not checked |
| Phase 7 | Remaining Pages (Invoices, Print Requests, Analytics, Settings, Trash, Help) | NOT REVALIDATED | No route-by-route review in this pass |
| Phase 8 | Permissions UI (Create Lab & Manage Users Page Pickers) | NOT REVALIDATED | Permission matrix findings remain |
| Phase 9 | Motion, Responsive (390px), Accessibility & Security Headers | NOT REVALIDATED | No viewport screenshots in this pass |
| Phase 10 | Logo Palette (`#081b3d`, `#0d2966`, `#13368f`, `#25c6bc`, `#0d9ab4`, `#a7f3d0`) & Dev Superadmin Seed | NOT REVALIDATED | No seed or RLS check in this pass |

---

## Detailed Feature & Route Checklist

| Route / Feature | Status | File Path | Verification Note |
|---|---|---|---|
| **Design Tokens, Logo Palette & Fonts** | NOT REVALIDATED | `src/app/globals.css`, `src/app/layout.tsx` | No contrast or screenshot check in this pass. |
| **Workspace Shell (Sidebar & Header)** | NOT REVALIDATED | `src/components/workspace/WorkspaceShell.tsx` | Code not visually checked in this pass. |
| **Login Page** | NOT REVALIDATED | `src/app/(public)/login/page.tsx` | Browser reached sign-in only; no visual parity comparison. |
| **Dashboard** | NOT REVALIDATED | `src/app/(lab)/lab/page.tsx`, `src/components/dashboard/DashboardView.tsx` | Known receivable/revenue/analytics findings remain. |
| **Tests Catalog** | NOT REVALIDATED | `src/app/(lab)/lab/tests/page.tsx`, `src/components/catalog/CatalogManager.tsx` | Catalog data accuracy not audited in this pass. |
| **Departments / Doctors / Stock / Expenses** | NOT REVALIDATED | `src/app/(lab)/lab/[section]/page.tsx`, `src/components/workspace/WorkspaceModules.tsx` | No route-by-route review in this pass. |
| **Test Billing** | PARTIAL | `src/app/(lab)/lab/[section]/page.tsx`, `src/components/workspace/WorkspaceModules.tsx`, `src/app/actions/workflows.ts`, `src/components/billing/ReceiptTemplates.tsx`, `src/components/billing/receipt.css`, `src/app/globals.css`, `supabase/migrations/202612100021_complete_billing.sql` | Added server-side patient search, inline patient details, quantity support, permission checks, a transaction-based billing RPC with database-priced lines and short sample codes, and thermal/A4 receipt preview/printing using server-returned data. The migration is unapplied; Receipt Settings integration, functional tests and authenticated screenshots remain. |
| **Patients** | NOT REVALIDATED | `src/app/(lab)/lab/patients/page.tsx`, `src/components/patients/PatientDirectory.tsx` | Reported patient-profile and balance findings remain. |
| **Samples Queue** | NOT REVALIDATED | `src/app/(lab)/lab/[section]/page.tsx`, `src/components/workspace/WorkspaceModules.tsx` | Worktree includes sample RPC row mapping; runtime route not exercised. |
| **Reports** | NOT REVALIDATED | `src/app/(lab)/lab/[section]/page.tsx`, `src/components/workspace/WorkspaceModules.tsx` | No interaction check in this pass. |
| **Invoice History / Print Requests / Analytics / Settings / Trash / Help** | NOT REVALIDATED | `src/app/(lab)/lab/[section]/page.tsx`, `src/components/workspace/WorkspaceModules.tsx` | Reported analytics/settings/help findings remain. |
| **Manage Users** | NOT REVALIDATED | `src/app/(lab)/lab/[section]/page.tsx`, `src/components/workspace/WorkspaceModules.tsx` | Reported permission matrix/email findings remain. |
| **Developer / Labs Console** | NOT REVALIDATED | `src/app/(platform)/platform/page.tsx`, `src/components/platform/CreateLabForm.tsx` | No sign-in or RLS test in this pass. |
| **Dev-only Superadmin Seed** | NOT REVALIDATED | `scripts/seed-dev-superadmin.mjs`, `package.json`, `README.md` | Seed script not run in this pass. |
| **Security Headers** | NOT REVALIDATED | `next.config.ts` | Header behavior not checked in this pass. |

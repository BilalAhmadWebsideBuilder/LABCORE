# LabCore Implementation Progress

## Evidence-based repair follow-up

The phase checklist below is pre-existing project documentation, not evidence that the supplied screenshot-based acceptance checks passed. This pass updated billing UI/actions and a new local migration, plus directly related shared headings/help/card spacing. Lint, typecheck and production build pass; no authenticated screenshots or database verification are available yet.

| Finding | Current status | Evidence from this pass |
|---|---|---|
| B1 | SEEN IN CODE ONLY | Desktop checkout now has its own viewport-bounded scroll; mobile resets it to normal flow. No authenticated screenshot. |
| B2 | SEEN IN CODE ONLY | Cart has quantity controls and separated price/quantity/remove columns; quantity-aware invoicing is implemented in the new RPC migration but has not been applied or exercised. No screenshot. |
| B3 | SEEN IN CODE ONLY | Billing starts with 20 patient choices and uses debounced server-side search; inline registration captures DOB, gender, email, address, category, referring doctor and clinical notes in the atomic billing migration. No database/browser verification. |
| B4 | PARTIAL | Department headings, explicit Add to Cart labels, quantity controls, discount permission checks, payment status, and the supplied thermal/A4 receipt templates are integrated with server-returned invoice data. Receipt Settings still do not control the template/formats, and the new RPC has not run. |
| B5 | PARTIAL | Billing reads a `services.sample_type` field and no longer substitutes `service_type` or a fabricated four-hour TAT. The schema migration is unapplied; catalog records have not been corrected or verified. |
| B6 | NOT VERIFIED | Search/filter controls remain; mobile and full-width control appearance were not visually checked. |
| B7 | NOT DONE | The supplied 43-test demo dataset was not integrated. |
| N1-N5 | NOT DONE | Financial aggregation, department revenue, date/currency consistency and cross-screen tests were not changed. |
| S1-S4 | NOT DONE | Sample board redesign, short codes, valid forward transitions and rejection dialog were not changed in this pass. |
| I1-I4 | NOT DONE | Protected lab identity and structured receipt settings were not implemented. |
| D1-D4 | NOT DONE | Dashboard and analytics layout/data corrections were not implemented. |
| U1-U3 | NOT DONE | Permission matrix, staff email/invite investigation and role label changes were not implemented. |
| R1 | NOT DONE | Reagent opening/adjustment stock actions were not implemented. |
| P1-P2 | NOT DONE | Patient profile and invoice history corrections were not implemented. |
| X1 | SEEN IN CODE ONLY | Removed shared “Laboratory workspace”/section eyebrow text and the header subtitle; no screenshot. |
| X2 | SEEN IN CODE ONLY | Added shared card padding; no visual verification. |
| X3 | SEEN IN CODE ONLY | Replaced developer/demo-oriented Help content with customer-facing workflow and support guidance; no screenshot. |
| X4-X5 | NOT DONE | Bell data and sidebar footer findings remain. |
| X6 | SEEN IN CODE ONLY | Added a title to the workspace loading state; no screenshot. |
| Sample status runtime error | SEEN IN CODE ONLY | The route maps the RPC's `sample_status`; the component also displays `Unknown status` rather than throwing if the value is absent. TypeScript/build pass, but authenticated sample-route verification remains unavailable. |

Validation:

- `npm run lint` — passed with 0 errors and 5 warnings (2 unused action-state parameters; 3 `<img>` optimization warnings, including the supplied receipt templates).
- `npm run typecheck` — passed after receipt template integration.
- `npm run build` — passed after receipt template integration.
- `git diff --check` — passed.
- `npm test` — not rerun for the new migration. Local Supabase reset/start could not create Postgres; the CLI attempted to resolve `public.ecr.aws/supabase/postgrest:v17.1`, which is unavailable. No hosted database was used.
- Browser visual/functional checks — not completed; authenticated screenshots and the billing acceptance flow remain unverified.
- Database migration/RPC checks — not run; `202612100021_complete_billing.sql` is present but unapplied.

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

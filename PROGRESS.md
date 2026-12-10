# LabCore Implementation Progress

## Evidence-based repair follow-up

The phase checklist below is pre-existing project documentation, not evidence that the supplied screenshot-based acceptance checks passed. In this repair pass, I reviewed the fix pack and current implementation, changed only the billing UI/data mapping noted below, and ran lint, typecheck, and production build. I could not reach an authenticated billing workspace in the browser (the local route redirected to sign-in), so no visual or interaction finding is marked VERIFIED. No database migration was created or deployed.

| Finding | Current status | Evidence from this pass |
|---|---|---|
| B1 | SEEN IN CODE ONLY | Desktop checkout now has its own viewport-bounded scroll; mobile resets it to normal flow. No authenticated screenshot. |
| B2 | PARTIAL | Cart rows now have separated name/price/remove columns. Quantity controls and quantity-aware invoice creation are not implemented. |
| B3 | PARTIAL | Existing patient registration now accepts date of birth. Patient search, full inline patient details, and atomic registration-with-billing are not implemented. |
| B4 | PARTIAL | Department headings and an Add to Cart label are present; the existing tile still toggles selection, and quantity-aware billing is absent. Existing database RPC still protects discount authorization and recomputes prices. |
| B5 | PARTIAL | Billing no longer presents `service_type` (`laboratory`) as a specimen type or invents a four-hour TAT. A real sample-type field and corrected catalog data are not implemented. |
| B6 | NOT VERIFIED | Search/filter controls remain; mobile and full-width control appearance were not visually checked. |
| B7 | NOT DONE | The supplied 43-test demo dataset was not integrated. |
| N1-N5 | NOT DONE | Financial aggregation, department revenue, date/currency consistency and cross-screen tests were not changed. |
| S1-S4 | NOT DONE | Sample board redesign, short codes, valid forward transitions and rejection dialog were not changed in this pass. |
| I1-I4 | NOT DONE | Protected lab identity and structured receipt settings were not implemented. |
| D1-D4 | NOT DONE | Dashboard and analytics layout/data corrections were not implemented. |
| U1-U3 | NOT DONE | Permission matrix, staff email/invite investigation and role label changes were not implemented. |
| R1 | NOT DONE | Reagent opening/adjustment stock actions were not implemented. |
| P1-P2 | NOT DONE | Patient profile and invoice history corrections were not implemented. |
| X1-X6 | NOT DONE | Shared headings/spacing, customer Help copy, bell, sidebar footer and print-request skeleton were not changed. |
| Sample status runtime error | SEEN IN CODE ONLY | The pre-existing worktree mapping translates the sample RPC's `sample_status` into the component's `status`; TypeScript/build pass. Runtime sample route was not authenticated and exercised. |

Validation:

- `npm run lint` - passed with 0 errors and 3 warnings.
- `npm run typecheck` — passed.
- `npm run build` — passed.
- `npm test` - attempted; failed because the local Supabase/Postgres service is unavailable at `127.0.0.1:54322` (`ECONNREFUSED`). No remote database was used.
- Browser visual/functional checks — not completed: `/lab/test-billing` redirected to `/login`; no local fake account credentials were supplied.
- Database migration/RPC checks — not run; no migration was added.

## Phases Overview

| Phase | Description | Status | Verification |
|---|---|---|---|
| Phase 0 | Inventory & Visual Gap Analysis | NOT REVALIDATED | No full route-by-route comparison in this pass |
| Phase 1 | Design Tokens, Fonts & Layout Shell | NOT REVALIDATED | No visual screenshot comparison in this pass |
| Phase 2 | Login Page (Hero, Animations, Demo Gating) | NOT REVALIDATED | No visual screenshot comparison in this pass |
| Phase 3 | Dashboard (Stats, Quick Actions, Charts, Pipeline, Stock Alerts) | NOT REVALIDATED | Known data/layout findings remain |
| Phase 4 | Shared List Pattern & Master-Data Pages (Tests, Depts, Doctors, Stock, Expenses) | NOT REVALIDATED | No route-by-route review in this pass |
| Phase 5 | Test Billing (Catalog Grid, Sticky Cart, Atomic RPC, Receipts) | PARTIAL | Static changes + lint/typecheck/build; atomic RPC, screenshots and acceptance flow remain unverified |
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
| **Test Billing** | PARTIAL | `src/app/(lab)/lab/[section]/page.tsx`, `src/components/workspace/WorkspaceModules.tsx`, `src/app/actions/workflows.ts`, `src/app/globals.css` | Existing invoice RPC remains price/discount guarded. Added checkout scroll, grouped catalog display, DOB input, permission-gated discount/new-patient affordances, and avoided false sample/TAT defaults. No quantity support, atomic new-patient registration, real specimen field, or authenticated screenshot yet. |
| **Patients** | NOT REVALIDATED | `src/app/(lab)/lab/patients/page.tsx`, `src/components/patients/PatientDirectory.tsx` | Reported patient-profile and balance findings remain. |
| **Samples Queue** | NOT REVALIDATED | `src/app/(lab)/lab/[section]/page.tsx`, `src/components/workspace/WorkspaceModules.tsx` | Worktree includes sample RPC row mapping; runtime route not exercised. |
| **Reports** | NOT REVALIDATED | `src/app/(lab)/lab/[section]/page.tsx`, `src/components/workspace/WorkspaceModules.tsx` | No interaction check in this pass. |
| **Invoice History / Print Requests / Analytics / Settings / Trash / Help** | NOT REVALIDATED | `src/app/(lab)/lab/[section]/page.tsx`, `src/components/workspace/WorkspaceModules.tsx` | Reported analytics/settings/help findings remain. |
| **Manage Users** | NOT REVALIDATED | `src/app/(lab)/lab/[section]/page.tsx`, `src/components/workspace/WorkspaceModules.tsx` | Reported permission matrix/email findings remain. |
| **Developer / Labs Console** | NOT REVALIDATED | `src/app/(platform)/platform/page.tsx`, `src/components/platform/CreateLabForm.tsx` | No sign-in or RLS test in this pass. |
| **Dev-only Superadmin Seed** | NOT REVALIDATED | `scripts/seed-dev-superadmin.mjs`, `package.json`, `README.md` | Seed script not run in this pass. |
| **Security Headers** | NOT REVALIDATED | `next.config.ts` | Header behavior not checked in this pass. |

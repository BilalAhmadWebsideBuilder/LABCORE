# LabCore Implementation Progress

## Phases Overview

| Phase | Description | Status |
|---|---|---|
| Phase 0 | Inventory & Visual Gap Analysis | DONE |
| Phase 1 | Design Tokens, Fonts & Layout Shell | DONE |
| Phase 2 | Login Page (Hero, Animations, Demo Accounts) | IN_PROGRESS |
| Phase 3 | Dashboard (Stats, Quick Actions, Charts, Pipeline, Stock Alerts) | PENDING |
| Phase 4 | Shared List Pattern & Master-Data Pages (Tests, Depts, Doctors, Stock, Expenses) | PENDING |
| Phase 5 | Test Billing (Catalog Grid, Sticky Cart, Atomic RPC, Receipts) | PENDING |
| Phase 6 | Patients, Samples & Reports (Split-pane, Kanban, Report Verification) | PENDING |
| Phase 7 | Remaining Pages (Invoices, Print Requests, Analytics, Settings, Trash, Help, Demo) | PENDING |
| Phase 8 | Permissions UI (Create Lab & Manage Users Page Pickers) | PENDING |
| Phase 9 | Motion, Responsive (390px), Accessibility & Prototype Parity Polish | PENDING |
| Phase 10 | Logo Color Palette Theme Refinement | PENDING |

---

## Detailed Feature & Route Checklist

| Route / Feature | Status | File Path | Note |
|---|---|---|---|
| **Design Tokens & Fonts** | PARTIAL | `src/app/globals.css` | Inter font exists; missing full prototype CSS variables, body gradients, and zoom: 1.15 support |
| **Workspace Shell (Sidebar)** | PARTIAL | `src/components/workspace/WorkspaceShell.tsx` | 208px/62px sidebar exists; needs emoji icons, label hiding, smooth transitions, prototype styling |
| **Workspace Shell (Header)** | PARTIAL | `src/components/workspace/WorkspaceShell.tsx` | Translucent header exists; needs rotating arrow, date chip, pulsing bell badge, avatar menu with sliders |
| **Login Page** | PARTIAL | `src/app/(public)/login/page.tsx` | Two-column layout exists; needs prototype animated hero (beakers, bubbles, molecule), demo role buttons |
| **Dashboard** | PARTIAL | `src/app/(lab)/lab/page.tsx` | Patient count exists; needs 4-7 domain stat cards, quick tiles, collections chart, donut, pipeline, stock alert card |
| **Tests Catalog** | PARTIAL | `src/app/(lab)/lab/tests/page.tsx`, `src/components/catalog/CatalogManager.tsx` | Catalog manager exists; needs modal-first CRUD, TAT tooltip, preparation/range fields, soft-delete |
| **Departments** | PARTIAL | `src/app/(lab)/lab/[section]/page.tsx` | Handled via generic table; needs prototype modal CRUD, head of department |
| **Referring Doctors** | PARTIAL | `src/app/(lab)/lab/[section]/page.tsx` | Generic table; needs modal CRUD (clinic, commission %, phone, specialty) |
| **Reagent Stock** | PARTIAL | `src/app/(lab)/lab/[section]/page.tsx` | Table exists; needs Low/Out badges, modal CRUD, shared stock-alert integration |
| **Expenses** | PARTIAL | `src/app/(lab)/lab/[section]/page.tsx` | Generic table; needs category dropdown, modal CRUD, receipt no, paid via |
| **Test Billing** | PARTIAL | `src/app/(lab)/lab/[section]/page.tsx`, `src/components/workspace/WorkspaceModules.tsx` | Invoice form exists; needs 1fr 370px layout, test chips, TAT badges, sticky cart, atomic RPC, printable receipt |
| **Patients** | PARTIAL | `src/app/(lab)/lab/patients/page.tsx`, `src/components/patients/PatientDirectory.tsx` | Split pane exists; needs balance receive payment, invoice history, report list, Add Patient modal |
| **Samples Queue** | PARTIAL | `src/app/(lab)/lab/[section]/page.tsx`, `src/components/workspace/WorkspaceModules.tsx` | Card list exists; needs 3-column Kanban (Collected, Processing, Done) with status forward buttons |
| **Reports** | PARTIAL | `src/app/(lab)/lab/[section]/page.tsx`, `src/components/workspace/WorkspaceModules.tsx` | Result entry exists; needs verification modal/action, publish flow, tokenized public view |
| **Invoice History** | PARTIAL | `src/app/(lab)/lab/[section]/page.tsx`, `src/components/workspace/WorkspaceModules.tsx` | Invoice list exists; needs receipt view modal/print, reprint request trigger |
| **Print Requests / My Print Requests** | PARTIAL | `src/app/(lab)/lab/[section]/page.tsx`, `src/components/workspace/WorkspaceModules.tsx` | Cards exist; needs prototype table queue, approve/reject buttons |
| **Analytics** | PARTIAL | `src/app/(lab)/lab/[section]/page.tsx`, `src/components/workspace/WorkspaceModules.tsx` | Basic metrics exist; needs revenue-by-department bars, profit RPC handling |
| **Settings** | PARTIAL | `src/app/(lab)/lab/[section]/page.tsx`, `src/components/workspace/WorkspaceModules.tsx` | Form exists; needs logo upload with live preview, receipt template selector, footer |
| **Trash Bin** | PARTIAL | `src/app/(lab)/lab/[section]/page.tsx`, `src/components/workspace/WorkspaceModules.tsx` | Exists; needs restore actions matching prototype format |
| **Help & Support** | PARTIAL | `src/app/(lab)/lab/[section]/page.tsx`, `src/app/(platform)/platform/help/page.tsx` | Exists; needs prototype copy and role tips |
| **Developer / Labs Console** | PARTIAL | `src/app/(platform)/platform/page.tsx` | Labs list exists; needs Create New Lab modal with boxed page-grant checkboxes |
| **Manage Users** | PARTIAL | `src/app/(lab)/lab/[section]/page.tsx`, `src/components/workspace/WorkspaceModules.tsx` | User list exists; needs Add User modal with role defaults & boxed page picker |
| **Role Demo Page** | MISSING | `src/app/(lab)/lab/[section]/page.tsx` | Demo role launcher missing from workspace |
| **Motion & Polish** | PARTIAL | `src/app/globals.css` | Some animations exist; needs full prototype keyframes (up, pop, flo, wob, bub, ring, rip), 390px mobile tuning |

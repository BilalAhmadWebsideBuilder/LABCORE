# LabCore Prototype Parity Audit

Generated: 2026-11-27T17:50:03.902Z

Screenshot-state counts: MATCH 0, DIFFERENT 408, MISSING 1, UNVERIFIED 8.
Feature-inventory counts: MATCH 5, DIFFERENT 21, MISSING 7, UNVERIFIED 2.

Captured 400 application page states.
Component styles are measured by pairing existing prototype and application DOM selectors; no data-parity attributes were added.

## Feature inventory

| Feature | Status | Prototype | Application | Evidence |
|---|---|---|---|---|
| Brand/logo identity | DIFFERENT | Prototype uses a blue flask mark and blue LabCore wordmark. | Application uses the existing teal pulse-circle LabCore mark. | docs/labcore versio v3.html:223, 327-328; src/components/brand/Logo.tsx |
| Login column proportions | MATCH | Equal 1fr / 1fr columns. | Equal 1fr / 1fr columns at large breakpoints. | docs/labcore versio v3.html:22; src/app/(public)/login/page.tsx:27 |
| Login hero illustration and background | DIFFERENT | Animated blue gradient with floating bubbles and lab illustration. | Dark teal hero with animated logo and outlined circles. | docs/labcore versio v3.html:72-80; src/app/(public)/login/page.tsx:25-34 |
| Login feature chips | DIFFERENT | Four compact feature chips. | Four larger icon-led feature cards. | docs/labcore versio v3.html:31-35; src/app/(public)/login/page.tsx:37-50 |
| Demo-role login buttons | MISSING | Demo roles are selectable from login. | No demo-role buttons are rendered. | docs/labcore versio v3.html:300-307; src/app/(public)/login/page.tsx |
| Sidebar expanded/collapsed widths | MATCH | 208px expanded and 62px collapsed on desktop. | 208px expanded and 62px collapsed on desktop. | docs/labcore versio v3.html:30, 86, 140; src/app/globals.css:92-112, 1093-1104 |
| Sidebar navigation icon style | DIFFERENT | Emoji-led navigation icons. | Lucide outline icons. | docs/labcore versio v3.html:146-159; src/components/workspace/WorkspaceShell.tsx:132-155 |
| Sidebar active item treatment | MATCH | Blue gradient active state with left accent. | Blue gradient active state with left accent. | docs/labcore versio v3.html:11-12; src/app/globals.css:210-240 |
| Workspace header height | MATCH | 60px fixed header. | 60px workspace header. | docs/labcore versio v3.html:13; src/app/globals.css:240-270 |
| Workspace header composition | DIFFERENT | Logo/lab identity, emoji page title, date chip, and account controls. | Lab logo/name, lucide page title, date, and account controls. | docs/labcore versio v3.html:85-93; src/components/workspace/WorkspaceShell.tsx:162-194 |
| Notification bell badge | DIFFERENT | Pulsing red count badge. | Numeric low-stock badge without the prototype pulse animation. | docs/labcore versio v3.html:90-91; src/components/workspace/WorkspaceShell.tsx:197-224; src/app/globals.css:295-309 |
| Stock-alert notification behavior | DIFFERENT | Bell opens a pulsing count and clickable alerts that navigate to their modules. | Bell shows a numeric low-stock count and clickable reagent-stock alerts; the alert menu styling differs. | docs/labcore versio v3.html:295-300; src/components/workspace/WorkspaceShell.tsx:197-231 |
| Account avatar | DIFFERENT | Lab logo image. | User initials. | docs/labcore versio v3.html:85-88; src/components/workspace/WorkspaceShell.tsx:225-240 |
| Theme/text-size control appearance | DIFFERENT | Compact emoji-labelled sliders. | Text buttons/settings with CSS switch presentation. | docs/labcore versio v3.html:93-99; src/components/workspace/WorkspaceShell.tsx:235-275 |
| Dashboard stat-card count and content | DIFFERENT | Four to seven domain metrics, depending on role. | Patient count and optional low-stock count. | docs/labcore versio v3.html:272-275; src/app/(lab)/lab/page.tsx:120-133 |
| Dashboard quick-action tiles | MISSING | Quick-action tile grid under the stats. | No quick-action tile grid on the dashboard. | docs/labcore versio v3.html:42; src/app/(lab)/lab/page.tsx:110-145 |
| Dashboard charts and donut | MISSING | Collection bars, sample donut, and category legend. | No chart/donut section on the dashboard. | docs/labcore versio v3.html:98-103, 277-283; src/app/(lab)/lab/page.tsx:110-145 |
| Dashboard sample pipeline | MISSING | Sample pipeline progress strip. | No pipeline visualization on the dashboard. | docs/labcore versio v3.html:101-103, 277-283; src/app/(lab)/lab/page.tsx:110-145 |
| Dashboard low-stock card | DIFFERENT | Dedicated stock rows/card. | Low-stock stat plus alerts inside the header bell. | docs/labcore versio v3.html:280-283; src/app/(lab)/lab/page.tsx:128-133 |
| Dashboard recent invoices | MISSING | Recent invoice table. | No recent invoice list on the dashboard. | docs/labcore versio v3.html:284; src/app/(lab)/lab/page.tsx:110-145 |
| Test Billing layout | DIFFERENT | Searchable two-column test-card grid and sticky 370px cart. | Invoice form with patient selector and checkbox test list. | docs/labcore versio v3.html:106-108; src/components/workspace/WorkspaceModules.tsx:230-291 |
| Patient directory split-pane geometry | MATCH | 300px patient list beside a details pane; stacks below 900px. | 300px patient list beside a details pane; stacks below 900px. | docs/labcore versio v3.html:110, 114; src/app/globals.css:780-790, 1090-1110 |
| Patient billing/report detail | MISSING | Patient detail contains invoices, balances, visits, and reports. | Selected detail shows demographics and directs users to other workspace modules. | docs/labcore versio v3.html:265-271; src/components/patients/PatientDirectory.tsx:143-173 |
| Sample work layout | DIFFERENT | Three-column kanban board. | Record cards with inline status/assignment forms. | docs/labcore versio v3.html:111-113; src/components/workspace/WorkspaceModules.tsx:668-710 |
| Reports workflow presentation | DIFFERENT | Table-oriented report list and modal workflow. | Cards with inline result, review, attachment, and publish forms. | docs/labcore versio v3.html:198-202; src/components/workspace/WorkspaceModules.tsx:780-912 |
| Invoice history and receipt presentation | DIFFERENT | Invoice table with receipt view and reprint action. | Invoice record cards with print and payment actions. | docs/labcore versio v3.html:203; src/components/workspace/WorkspaceModules.tsx:618-650 |
| Print-request queue presentation | DIFFERENT | Request table with approve/reject actions. | Card-style requests with inline decision form. | docs/labcore versio v3.html:206; src/components/workspace/WorkspaceModules.tsx:1339-1378 |
| Analytics chart presentation | DIFFERENT | Revenue bars and category visualizations. | Summary stat cards. | docs/labcore versio v3.html:207-211; src/components/workspace/WorkspaceModules.tsx:1127-1144 |
| Settings logo upload/preview | MISSING | Logo upload and preview in lab settings. | Settings form has no logo upload/preview control. | docs/labcore versio v3.html:220-224; src/components/workspace/WorkspaceModules.tsx:1255-1295 |
| Create Lab modal and page grants | DIFFERENT | Modal includes a page-grant picker. | Inline form covers lab/admin metadata; no page-grant picker. | docs/labcore versio v3.html:221-229; src/components/platform/CreateLabForm.tsx:8-97 |
| Add User modal and role/page access | DIFFERENT | Modal combines role selection and page permissions. | Inline invite/access forms; different layout and flow. | docs/labcore versio v3.html:311-316; src/components/workspace/WorkspaceModules.tsx:1146-1252 |
| Dark-theme palette | DIFFERENT | Navy background palette. | Deep teal background palette. | docs/labcore versio v3.html:1-21; src/app/globals.css:1-90 |
| Responsive behavior across all role routes | UNVERIFIED | 390px mobile state is captured per role/page. | Mobile CSS overrides are present; full behavior parity is not established by source inspection alone. | parity/output/prototype; parity/output/app |
| Component-level selector coverage | UNVERIFIED | Computed styles captured for named components. | Existing DOM selectors are used; component counterparts absent from a route are reported as missing. | parity/capture-app.mjs; parity/compare.mjs |
| Browser icon-library coverage | DIFFERENT | Emoji icons dominate the interface. | Lucide React icons are used in key shell, patient, login, and module views. | docs/labcore versio v3.html:85-159; src/components/workspace/WorkspaceShell.tsx:1-40 |

## Top 30 visible differences

| # | Feature | Prototype | Application | Evidence |
|---:|---|---|---|---|
| 1 | Dashboard content density | 4–7 stats, quick actions, charts, pipeline, stock, recent invoices. | Patient and optional low-stock stats with a patient next step. | docs/labcore versio v3.html:272-284; src/app/(lab)/lab/page.tsx:110-145 |
| 2 | Test Billing composition | Test grid plus sticky 370px cart. | Single invoice form and checkbox list. | docs/labcore versio v3.html:106-108; src/components/workspace/WorkspaceModules.tsx:230-291 |
| 3 | Login hero art | Animated blue lab illustration and floating bubbles. | Teal logo animation with outlined circles. | docs/labcore versio v3.html:72-80; src/app/(public)/login/page.tsx:25-34 |
| 4 | Login feature chip treatment | Four compact chips. | Four larger icon-led feature cards. | docs/labcore versio v3.html:31-35; src/app/(public)/login/page.tsx:41-54 |
| 5 | Patient detail | Patient financial and report information in the detail pane. | Demographics plus links to other workspace modules. | docs/labcore versio v3.html:265-271; src/components/patients/PatientDirectory.tsx:143-173 |
| 6 | Sample workflow layout | Three-column kanban board. | Vertical record cards and inline forms. | docs/labcore versio v3.html:111-113; src/components/workspace/WorkspaceModules.tsx:668-710 |
| 7 | Dashboard quick actions | Visible tile grid. | No tile grid. | docs/labcore versio v3.html:42; src/app/(lab)/lab/page.tsx:110-145 |
| 8 | Dashboard charts | Collection bars, donut, and legend. | No dashboard charts. | docs/labcore versio v3.html:98-103, 277-283; src/app/(lab)/lab/page.tsx:110-145 |
| 9 | Dashboard recent invoices | Recent-invoice table. | No recent-invoice section. | docs/labcore versio v3.html:284; src/app/(lab)/lab/page.tsx:110-145 |
| 10 | Dashboard stock panel | Stock card with item rows. | Low-stock stat and bell alert list. | docs/labcore versio v3.html:280-283; src/app/(lab)/lab/page.tsx:128-133 |
| 11 | Report list layout | Table-first report interface. | Cards with inline actions/forms. | docs/labcore versio v3.html:198-202; src/components/workspace/WorkspaceModules.tsx:780-912 |
| 12 | Invoice history layout | Table with receipt and reprint buttons. | Invoice cards with print/payment actions. | docs/labcore versio v3.html:203; src/components/workspace/WorkspaceModules.tsx:618-650 |
| 13 | Analytics visualization | Revenue/category bars. | Metric cards only. | docs/labcore versio v3.html:207-211; src/components/workspace/WorkspaceModules.tsx:1127-1144 |
| 14 | Print-request review | Table-based queue. | Card-based queue with inline decisions. | docs/labcore versio v3.html:206; src/components/workspace/WorkspaceModules.tsx:1339-1378 |
| 15 | Dark-mode palette | Navy surfaces. | Deep teal surfaces. | docs/labcore versio v3.html:1-21; src/app/globals.css:1-90 |
| 16 | Create Lab flow | Modal with permissions picker. | Inline metadata form without the picker. | docs/labcore versio v3.html:221-229; src/components/platform/CreateLabForm.tsx:8-97 |
| 17 | Add User flow | Modal for role and page grants. | Inline invite and access forms. | docs/labcore versio v3.html:311-316; src/components/workspace/WorkspaceModules.tsx:1146-1252 |
| 18 | Sidebar iconography | Emoji icons. | Lucide outline icons. | docs/labcore versio v3.html:146-159; src/components/workspace/WorkspaceShell.tsx:132-155 |
| 19 | Login demo roles | One-click demo role buttons. | No demo-role buttons. | docs/labcore versio v3.html:300-307; src/app/(public)/login/page.tsx |
| 20 | Brand mark | Blue flask mark. | Teal pulse-circle mark retained from the application branding. | docs/labcore versio v3.html:223, 327-328; src/components/brand/Logo.tsx |
| 21 | Bell badge animation | Pulsing red numeric badge. | Numeric red badge without the pulse animation. | docs/labcore versio v3.html:90-91; src/components/workspace/WorkspaceShell.tsx:197-224; src/app/globals.css:295-309 |
| 22 | Bell alert menu treatment | Pulsing count and compact alert rows. | Counted reagent alerts with a larger review-stock action. | docs/labcore versio v3.html:90-91, 295-300; src/components/workspace/WorkspaceShell.tsx:197-231 |
| 23 | Account avatar | Lab logo image. | User initials. | docs/labcore versio v3.html:85-88; src/components/workspace/WorkspaceShell.tsx:225-240 |
| 24 | Theme/text controls | Emoji-labelled sliders. | Buttons/settings with a different switch treatment. | docs/labcore versio v3.html:93-99; src/components/workspace/WorkspaceShell.tsx:235-275 |
| 25 | Stock notification presentation | Counted, pulsing, clickable alerts that navigate to their modules. | Counted and clickable stock alerts; the count does not pulse. | docs/labcore versio v3.html:90-91, 295-300; src/components/workspace/WorkspaceShell.tsx:197-231; src/app/globals.css:295-309 |
| 26 | Patient toolbar/detail density | List, demographic detail, and billing/report summaries. | Searchable list and demographic detail only. | docs/labcore versio v3.html:265-271; src/components/patients/PatientDirectory.tsx:108-173 |
| 27 | Settings logo control | Upload and preview. | No logo upload/preview field. | docs/labcore versio v3.html:220-224; src/components/workspace/WorkspaceModules.tsx:1255-1295 |
| 28 | Dashboard sample pipeline | Progress strip. | No equivalent dashboard element. | docs/labcore versio v3.html:101-103, 277-283; src/app/(lab)/lab/page.tsx:110-145 |
| 29 | Receipt list treatment | Table rows with total/paid/status columns. | Cards with totals and inline payment actions. | docs/labcore versio v3.html:203; src/components/workspace/WorkspaceModules.tsx:618-650 |
| 30 | Mobile layout | Sidebar compacts to 56px and patient/billing layouts stack at narrow widths. | Sidebar compacts to 56px and patient panes stack; billing uses a different form layout. | docs/labcore versio v3.html:114, 140; src/app/globals.css:1090-1160 |

## Icon-library import locations

- `src/components/workspace/WorkspaceShell.tsx`
- `src/components/patients/PatientDirectory.tsx`
- `src/app/(lab)/lab/page.tsx`
- `src/app/(doctor)/doctor/page.tsx`
- `src/app/(public)/login/page.tsx`
- `src/app/(public)/status/page.tsx`
- `src/app/(public)/activate/[token]/page.tsx`

## Capture and comparison method

Captured 408 prototype page states and 400 application page states. Captures cover the seeded roles, light/dark theme, desktop/mobile viewport, and expanded/collapsed sidebar where accessible.
Pixel comparison uses screenshots with table-cell text hidden to reduce data-driven differences. Difference images are in `parity/output/diffs/`; raw and masked captures are retained under `parity/output/`.
Computed styles are captured for named components on both sides using existing DOM selectors. Per-state `comparedComponentStyles` and style-property differences are recorded in the JSON report; absent component counterparts are listed without adding instrumentation attributes.

Reproduction: `npm --prefix parity run capture:prototype`; `npm --prefix parity run capture:prototype:modals`; start/reset only the local Supabase stack; `npm --prefix parity run seed:accounts`; run the local app on port 3001 with local Supabase environment variables; `npm --prefix parity run capture:app`; `npm --prefix parity run compare`.

| Role / page / mode | Status | Pixel diff | Evidence |
|---|---|---:|---|
| developer|Labs|light|desktop|false | DIFFERENT | 94.91% | http://127.0.0.1:3001/platform |
| developer|Labs|light|desktop|true | DIFFERENT | 96.79% | http://127.0.0.1:3001/platform |
| developer|Labs|dark|desktop|false | DIFFERENT | 25.37% | http://127.0.0.1:3001/platform |
| developer|Labs|dark|desktop|true | DIFFERENT | 19.6% | http://127.0.0.1:3001/platform |
| developer|Labs|light|mobile|false | DIFFERENT | —% | Screenshot dimensions differ. |
| developer|Labs|light|mobile|true | DIFFERENT | —% | Screenshot dimensions differ. |
| developer|Labs|dark|mobile|false | DIFFERENT | —% | Screenshot dimensions differ. |
| developer|Labs|dark|mobile|true | DIFFERENT | —% | Screenshot dimensions differ. |
| developer|Demo|light|desktop|false | UNVERIFIED | —% | No corresponding application capture. |
| developer|Demo|light|desktop|true | UNVERIFIED | —% | No corresponding application capture. |
| developer|Demo|dark|desktop|false | UNVERIFIED | —% | No corresponding application capture. |
| developer|Demo|dark|desktop|true | UNVERIFIED | —% | No corresponding application capture. |
| developer|Demo|light|mobile|false | UNVERIFIED | —% | No corresponding application capture. |
| developer|Demo|light|mobile|true | UNVERIFIED | —% | No corresponding application capture. |
| developer|Demo|dark|mobile|false | UNVERIFIED | —% | No corresponding application capture. |
| developer|Demo|dark|mobile|true | UNVERIFIED | —% | No corresponding application capture. |
| developer|Help|light|desktop|false | DIFFERENT | 96.62% | http://127.0.0.1:3001/platform/help |
| developer|Help|light|desktop|true | DIFFERENT | 97.6% | http://127.0.0.1:3001/platform/help |
| developer|Help|dark|desktop|false | DIFFERENT | 14.91% | http://127.0.0.1:3001/platform/help |
| developer|Help|dark|desktop|true | DIFFERENT | 5.85% | http://127.0.0.1:3001/platform/help |
| developer|Help|light|mobile|false | DIFFERENT | 90.07% | http://127.0.0.1:3001/platform/help |
| developer|Help|light|mobile|true | DIFFERENT | 92.89% | http://127.0.0.1:3001/platform/help |
| developer|Help|dark|mobile|false | DIFFERENT | 50.71% | http://127.0.0.1:3001/platform/help |
| developer|Help|dark|mobile|true | DIFFERENT | 18.07% | http://127.0.0.1:3001/platform/help |
| lab_admin|Dashboard|light|desktop|false | DIFFERENT | —% | Screenshot dimensions differ. |
| lab_admin|Dashboard|light|desktop|true | DIFFERENT | —% | Screenshot dimensions differ. |
| lab_admin|Dashboard|dark|desktop|false | DIFFERENT | —% | Screenshot dimensions differ. |
| lab_admin|Dashboard|dark|desktop|true | DIFFERENT | —% | Screenshot dimensions differ. |
| lab_admin|Dashboard|light|mobile|false | DIFFERENT | —% | Screenshot dimensions differ. |
| lab_admin|Dashboard|light|mobile|true | DIFFERENT | —% | Screenshot dimensions differ. |
| lab_admin|Dashboard|dark|mobile|false | DIFFERENT | —% | Screenshot dimensions differ. |
| lab_admin|Dashboard|dark|mobile|true | DIFFERENT | —% | Screenshot dimensions differ. |
| lab_admin|Test Billing|light|desktop|false | DIFFERENT | 9.48% | http://127.0.0.1:3001/lab/test-billing |
| lab_admin|Test Billing|light|desktop|true | DIFFERENT | 7.72% | http://127.0.0.1:3001/lab/test-billing |
| lab_admin|Test Billing|dark|desktop|false | DIFFERENT | 10.99% | http://127.0.0.1:3001/lab/test-billing |
| lab_admin|Test Billing|dark|desktop|true | DIFFERENT | 9.4% | http://127.0.0.1:3001/lab/test-billing |
| lab_admin|Test Billing|light|mobile|false | DIFFERENT | —% | Screenshot dimensions differ. |
| lab_admin|Test Billing|light|mobile|true | DIFFERENT | —% | Screenshot dimensions differ. |
| lab_admin|Test Billing|dark|mobile|false | DIFFERENT | —% | Screenshot dimensions differ. |
| lab_admin|Test Billing|dark|mobile|true | DIFFERENT | —% | Screenshot dimensions differ. |
| lab_admin|Tests|light|desktop|false | DIFFERENT | —% | Screenshot dimensions differ. |
| lab_admin|Tests|light|desktop|true | DIFFERENT | —% | Screenshot dimensions differ. |
| lab_admin|Tests|dark|desktop|false | DIFFERENT | —% | Screenshot dimensions differ. |
| lab_admin|Tests|dark|desktop|true | DIFFERENT | —% | Screenshot dimensions differ. |
| lab_admin|Tests|light|mobile|false | DIFFERENT | —% | Screenshot dimensions differ. |
| lab_admin|Tests|light|mobile|true | DIFFERENT | —% | Screenshot dimensions differ. |
| lab_admin|Tests|dark|mobile|false | DIFFERENT | —% | Screenshot dimensions differ. |
| lab_admin|Tests|dark|mobile|true | DIFFERENT | —% | Screenshot dimensions differ. |
| lab_admin|Departments|light|desktop|false | DIFFERENT | —% | Screenshot dimensions differ. |
| lab_admin|Departments|light|desktop|true | DIFFERENT | —% | Screenshot dimensions differ. |
| lab_admin|Departments|dark|desktop|false | DIFFERENT | —% | Screenshot dimensions differ. |
| lab_admin|Departments|dark|desktop|true | DIFFERENT | —% | Screenshot dimensions differ. |
| lab_admin|Departments|light|mobile|false | DIFFERENT | —% | Screenshot dimensions differ. |
| lab_admin|Departments|light|mobile|true | DIFFERENT | —% | Screenshot dimensions differ. |
| lab_admin|Departments|dark|mobile|false | DIFFERENT | —% | Screenshot dimensions differ. |
| lab_admin|Departments|dark|mobile|true | DIFFERENT | —% | Screenshot dimensions differ. |
| lab_admin|Samples|light|desktop|false | DIFFERENT | 3.92% | http://127.0.0.1:3001/lab/samples |
| lab_admin|Samples|light|desktop|true | DIFFERENT | 2.01% | http://127.0.0.1:3001/lab/samples |
| lab_admin|Samples|dark|desktop|false | DIFFERENT | 7.6% | http://127.0.0.1:3001/lab/samples |
| lab_admin|Samples|dark|desktop|true | DIFFERENT | 6.46% | http://127.0.0.1:3001/lab/samples |
| lab_admin|Samples|light|mobile|false | DIFFERENT | —% | Screenshot dimensions differ. |
| lab_admin|Samples|light|mobile|true | DIFFERENT | 8.53% | http://127.0.0.1:3001/lab/samples |
| lab_admin|Samples|dark|mobile|false | DIFFERENT | —% | Screenshot dimensions differ. |
| lab_admin|Samples|dark|mobile|true | DIFFERENT | 21.27% | http://127.0.0.1:3001/lab/samples |
| lab_admin|Patients|light|desktop|false | DIFFERENT | 5.49% | http://127.0.0.1:3001/lab/patients |
| lab_admin|Patients|light|desktop|true | DIFFERENT | 3.74% | http://127.0.0.1:3001/lab/patients |
| lab_admin|Patients|dark|desktop|false | DIFFERENT | 6.9% | http://127.0.0.1:3001/lab/patients |
| lab_admin|Patients|dark|desktop|true | DIFFERENT | 5.36% | http://127.0.0.1:3001/lab/patients |
| lab_admin|Patients|light|mobile|false | DIFFERENT | —% | Screenshot dimensions differ. |
| lab_admin|Patients|light|mobile|true | DIFFERENT | —% | Screenshot dimensions differ. |
| lab_admin|Patients|dark|mobile|false | DIFFERENT | —% | Screenshot dimensions differ. |
| lab_admin|Patients|dark|mobile|true | DIFFERENT | —% | Screenshot dimensions differ. |
| lab_admin|Reports|light|desktop|false | DIFFERENT | 3.91% | http://127.0.0.1:3001/lab/reports |
| lab_admin|Reports|light|desktop|true | DIFFERENT | 1.99% | http://127.0.0.1:3001/lab/reports |
| lab_admin|Reports|dark|desktop|false | DIFFERENT | 4.74% | http://127.0.0.1:3001/lab/reports |
| lab_admin|Reports|dark|desktop|true | DIFFERENT | 2.88% | http://127.0.0.1:3001/lab/reports |
| lab_admin|Reports|light|mobile|false | DIFFERENT | —% | Screenshot dimensions differ. |
| lab_admin|Reports|light|mobile|true | DIFFERENT | 7.03% | http://127.0.0.1:3001/lab/reports |
| lab_admin|Reports|dark|mobile|false | DIFFERENT | —% | Screenshot dimensions differ. |
| lab_admin|Reports|dark|mobile|true | DIFFERENT | 7.32% | http://127.0.0.1:3001/lab/reports |
| lab_admin|Invoice History|light|desktop|false | DIFFERENT | 3.84% | http://127.0.0.1:3001/lab/invoice-history |
| lab_admin|Invoice History|light|desktop|true | DIFFERENT | 1.94% | http://127.0.0.1:3001/lab/invoice-history |
| lab_admin|Invoice History|dark|desktop|false | DIFFERENT | 4.33% | http://127.0.0.1:3001/lab/invoice-history |
| lab_admin|Invoice History|dark|desktop|true | DIFFERENT | 2.5% | http://127.0.0.1:3001/lab/invoice-history |
| lab_admin|Invoice History|light|mobile|false | DIFFERENT | —% | Screenshot dimensions differ. |
| lab_admin|Invoice History|light|mobile|true | DIFFERENT | 6.95% | http://127.0.0.1:3001/lab/invoice-history |
| lab_admin|Invoice History|dark|mobile|false | DIFFERENT | —% | Screenshot dimensions differ. |
| lab_admin|Invoice History|dark|mobile|true | DIFFERENT | 7.18% | http://127.0.0.1:3001/lab/invoice-history |
| lab_admin|Referring Doctors|light|desktop|false | DIFFERENT | 5.88% | http://127.0.0.1:3001/lab/referring-doctors |
| lab_admin|Referring Doctors|light|desktop|true | DIFFERENT | 4.07% | http://127.0.0.1:3001/lab/referring-doctors |
| lab_admin|Referring Doctors|dark|desktop|false | DIFFERENT | 6.58% | http://127.0.0.1:3001/lab/referring-doctors |
| lab_admin|Referring Doctors|dark|desktop|true | DIFFERENT | 4.84% | http://127.0.0.1:3001/lab/referring-doctors |
| lab_admin|Referring Doctors|light|mobile|false | DIFFERENT | —% | Screenshot dimensions differ. |
| lab_admin|Referring Doctors|light|mobile|true | DIFFERENT | —% | Screenshot dimensions differ. |
| lab_admin|Referring Doctors|dark|mobile|false | DIFFERENT | —% | Screenshot dimensions differ. |
| lab_admin|Referring Doctors|dark|mobile|true | DIFFERENT | —% | Screenshot dimensions differ. |
| lab_admin|Reagent Stock|light|desktop|false | DIFFERENT | 5.56% | http://127.0.0.1:3001/lab/reagent-stock |
| lab_admin|Reagent Stock|light|desktop|true | DIFFERENT | 3.74% | http://127.0.0.1:3001/lab/reagent-stock |
| lab_admin|Reagent Stock|dark|desktop|false | DIFFERENT | 6.8% | http://127.0.0.1:3001/lab/reagent-stock |
| lab_admin|Reagent Stock|dark|desktop|true | DIFFERENT | 5.06% | http://127.0.0.1:3001/lab/reagent-stock |
| lab_admin|Reagent Stock|light|mobile|false | DIFFERENT | —% | Screenshot dimensions differ. |
| lab_admin|Reagent Stock|light|mobile|true | DIFFERENT | —% | Screenshot dimensions differ. |
| lab_admin|Reagent Stock|dark|mobile|false | DIFFERENT | —% | Screenshot dimensions differ. |
| lab_admin|Reagent Stock|dark|mobile|true | DIFFERENT | —% | Screenshot dimensions differ. |
| lab_admin|Expenses|light|desktop|false | DIFFERENT | 5.7% | http://127.0.0.1:3001/lab/expenses |
| lab_admin|Expenses|light|desktop|true | DIFFERENT | 3.84% | http://127.0.0.1:3001/lab/expenses |
| lab_admin|Expenses|dark|desktop|false | DIFFERENT | 6.41% | http://127.0.0.1:3001/lab/expenses |
| lab_admin|Expenses|dark|desktop|true | DIFFERENT | 4.61% | http://127.0.0.1:3001/lab/expenses |
| lab_admin|Expenses|light|mobile|false | DIFFERENT | —% | Screenshot dimensions differ. |
| lab_admin|Expenses|light|mobile|true | DIFFERENT | —% | Screenshot dimensions differ. |
| lab_admin|Expenses|dark|mobile|false | DIFFERENT | —% | Screenshot dimensions differ. |
| lab_admin|Expenses|dark|mobile|true | DIFFERENT | —% | Screenshot dimensions differ. |
| lab_admin|Analytics|light|desktop|false | DIFFERENT | 5.78% | http://127.0.0.1:3001/lab/analytics |
| lab_admin|Analytics|light|desktop|true | DIFFERENT | 4.01% | http://127.0.0.1:3001/lab/analytics |
| lab_admin|Analytics|dark|desktop|false | DIFFERENT | 13.07% | http://127.0.0.1:3001/lab/analytics |
| lab_admin|Analytics|dark|desktop|true | DIFFERENT | 12.18% | http://127.0.0.1:3001/lab/analytics |
| lab_admin|Analytics|light|mobile|false | DIFFERENT | —% | Screenshot dimensions differ. |
| lab_admin|Analytics|light|mobile|true | DIFFERENT | —% | Screenshot dimensions differ. |
| lab_admin|Analytics|dark|mobile|false | DIFFERENT | —% | Screenshot dimensions differ. |
| lab_admin|Analytics|dark|mobile|true | DIFFERENT | —% | Screenshot dimensions differ. |
| lab_admin|Manage Users|light|desktop|false | DIFFERENT | —% | Screenshot dimensions differ. |
| lab_admin|Manage Users|light|desktop|true | DIFFERENT | —% | Screenshot dimensions differ. |
| lab_admin|Manage Users|dark|desktop|false | DIFFERENT | —% | Screenshot dimensions differ. |
| lab_admin|Manage Users|dark|desktop|true | DIFFERENT | —% | Screenshot dimensions differ. |
| lab_admin|Manage Users|light|mobile|false | DIFFERENT | —% | Screenshot dimensions differ. |
| lab_admin|Manage Users|light|mobile|true | DIFFERENT | —% | Screenshot dimensions differ. |
| lab_admin|Manage Users|dark|mobile|false | DIFFERENT | —% | Screenshot dimensions differ. |
| lab_admin|Manage Users|dark|mobile|true | DIFFERENT | —% | Screenshot dimensions differ. |
| lab_admin|Print Requests|light|desktop|false | DIFFERENT | 3.57% | http://127.0.0.1:3001/lab/print-requests |
| lab_admin|Print Requests|light|desktop|true | DIFFERENT | 1.61% | http://127.0.0.1:3001/lab/print-requests |
| lab_admin|Print Requests|dark|desktop|false | DIFFERENT | 3.74% | http://127.0.0.1:3001/lab/print-requests |
| lab_admin|Print Requests|dark|desktop|true | DIFFERENT | 1.79% | http://127.0.0.1:3001/lab/print-requests |
| lab_admin|Print Requests|light|mobile|false | DIFFERENT | —% | Screenshot dimensions differ. |
| lab_admin|Print Requests|light|mobile|true | DIFFERENT | 6.7% | http://127.0.0.1:3001/lab/print-requests |
| lab_admin|Print Requests|dark|mobile|false | DIFFERENT | —% | Screenshot dimensions differ. |
| lab_admin|Print Requests|dark|mobile|true | DIFFERENT | 6.79% | http://127.0.0.1:3001/lab/print-requests |
| lab_admin|Settings|light|desktop|false | DIFFERENT | 12.3% | http://127.0.0.1:3001/lab/settings |
| lab_admin|Settings|light|desktop|true | DIFFERENT | 10.59% | http://127.0.0.1:3001/lab/settings |
| lab_admin|Settings|dark|desktop|false | DIFFERENT | 13.17% | http://127.0.0.1:3001/lab/settings |
| lab_admin|Settings|dark|desktop|true | DIFFERENT | 11.59% | http://127.0.0.1:3001/lab/settings |
| lab_admin|Settings|light|mobile|false | DIFFERENT | —% | Screenshot dimensions differ. |
| lab_admin|Settings|light|mobile|true | DIFFERENT | —% | Screenshot dimensions differ. |
| lab_admin|Settings|dark|mobile|false | DIFFERENT | —% | Screenshot dimensions differ. |
| lab_admin|Settings|dark|mobile|true | DIFFERENT | —% | Screenshot dimensions differ. |
| lab_admin|Trash Bin|light|desktop|false | DIFFERENT | 3.24% | http://127.0.0.1:3001/lab/trash-bin |
| lab_admin|Trash Bin|light|desktop|true | DIFFERENT | 1.5% | http://127.0.0.1:3001/lab/trash-bin |
| lab_admin|Trash Bin|dark|desktop|false | DIFFERENT | 3.41% | http://127.0.0.1:3001/lab/trash-bin |
| lab_admin|Trash Bin|dark|desktop|true | DIFFERENT | 1.69% | http://127.0.0.1:3001/lab/trash-bin |
| lab_admin|Trash Bin|light|mobile|false | DIFFERENT | 10.7% | http://127.0.0.1:3001/lab/trash-bin |
| lab_admin|Trash Bin|light|mobile|true | DIFFERENT | 6.1% | http://127.0.0.1:3001/lab/trash-bin |
| lab_admin|Trash Bin|dark|mobile|false | DIFFERENT | 11.02% | http://127.0.0.1:3001/lab/trash-bin |
| lab_admin|Trash Bin|dark|mobile|true | DIFFERENT | 6.19% | http://127.0.0.1:3001/lab/trash-bin |
| lab_admin|Help|light|desktop|false | DIFFERENT | 3.99% | http://127.0.0.1:3001/lab/help |
| lab_admin|Help|light|desktop|true | DIFFERENT | 2.39% | http://127.0.0.1:3001/lab/help |
| lab_admin|Help|dark|desktop|false | DIFFERENT | 4.31% | http://127.0.0.1:3001/lab/help |
| lab_admin|Help|dark|desktop|true | DIFFERENT | 2.74% | http://127.0.0.1:3001/lab/help |
| lab_admin|Help|light|mobile|false | DIFFERENT | —% | Screenshot dimensions differ. |
| lab_admin|Help|light|mobile|true | DIFFERENT | 9.95% | http://127.0.0.1:3001/lab/help |
| lab_admin|Help|dark|mobile|false | DIFFERENT | —% | Screenshot dimensions differ. |
| lab_admin|Help|dark|mobile|true | DIFFERENT | 11.05% | http://127.0.0.1:3001/lab/help |
| lab_manager|Dashboard|light|desktop|false | DIFFERENT | 5.4% | http://127.0.0.1:3001/lab |
| lab_manager|Dashboard|light|desktop|true | DIFFERENT | 3.91% | http://127.0.0.1:3001/lab |
| lab_manager|Dashboard|dark|desktop|false | DIFFERENT | 9.01% | http://127.0.0.1:3001/lab |
| lab_manager|Dashboard|dark|desktop|true | DIFFERENT | 8.32% | http://127.0.0.1:3001/lab |
| lab_manager|Dashboard|light|mobile|false | DIFFERENT | —% | Screenshot dimensions differ. |
| lab_manager|Dashboard|light|mobile|true | DIFFERENT | —% | Screenshot dimensions differ. |
| lab_manager|Dashboard|dark|mobile|false | DIFFERENT | —% | Screenshot dimensions differ. |
| lab_manager|Dashboard|dark|mobile|true | DIFFERENT | —% | Screenshot dimensions differ. |
| lab_manager|Tests|light|desktop|false | DIFFERENT | —% | Screenshot dimensions differ. |
| lab_manager|Tests|light|desktop|true | DIFFERENT | —% | Screenshot dimensions differ. |
| lab_manager|Tests|dark|desktop|false | DIFFERENT | —% | Screenshot dimensions differ. |
| lab_manager|Tests|dark|desktop|true | DIFFERENT | —% | Screenshot dimensions differ. |
| lab_manager|Tests|light|mobile|false | DIFFERENT | —% | Screenshot dimensions differ. |
| lab_manager|Tests|light|mobile|true | DIFFERENT | —% | Screenshot dimensions differ. |
| lab_manager|Tests|dark|mobile|false | DIFFERENT | —% | Screenshot dimensions differ. |
| lab_manager|Tests|dark|mobile|true | DIFFERENT | —% | Screenshot dimensions differ. |
| lab_manager|Departments|light|desktop|false | DIFFERENT | —% | Screenshot dimensions differ. |
| lab_manager|Departments|light|desktop|true | DIFFERENT | —% | Screenshot dimensions differ. |
| lab_manager|Departments|dark|desktop|false | DIFFERENT | —% | Screenshot dimensions differ. |
| lab_manager|Departments|dark|desktop|true | DIFFERENT | —% | Screenshot dimensions differ. |
| lab_manager|Departments|light|mobile|false | DIFFERENT | —% | Screenshot dimensions differ. |
| lab_manager|Departments|light|mobile|true | DIFFERENT | —% | Screenshot dimensions differ. |
| lab_manager|Departments|dark|mobile|false | DIFFERENT | —% | Screenshot dimensions differ. |
| lab_manager|Departments|dark|mobile|true | DIFFERENT | —% | Screenshot dimensions differ. |
| lab_manager|Samples|light|desktop|false | DIFFERENT | 3.34% | http://127.0.0.1:3001/lab/samples |
| lab_manager|Samples|light|desktop|true | DIFFERENT | 1.82% | http://127.0.0.1:3001/lab/samples |
| lab_manager|Samples|dark|desktop|false | DIFFERENT | 7.02% | http://127.0.0.1:3001/lab/samples |
| lab_manager|Samples|dark|desktop|true | DIFFERENT | 6.27% | http://127.0.0.1:3001/lab/samples |
| lab_manager|Samples|light|mobile|false | DIFFERENT | —% | Screenshot dimensions differ. |
| lab_manager|Samples|light|mobile|true | DIFFERENT | 7.88% | http://127.0.0.1:3001/lab/samples |
| lab_manager|Samples|dark|mobile|false | DIFFERENT | —% | Screenshot dimensions differ. |
| lab_manager|Samples|dark|mobile|true | DIFFERENT | 20.62% | http://127.0.0.1:3001/lab/samples |
| lab_manager|Reports|light|desktop|false | DIFFERENT | 3.14% | http://127.0.0.1:3001/lab/reports |
| lab_manager|Reports|light|desktop|true | DIFFERENT | 1.63% | http://127.0.0.1:3001/lab/reports |
| lab_manager|Reports|dark|desktop|false | DIFFERENT | 3.91% | http://127.0.0.1:3001/lab/reports |
| lab_manager|Reports|dark|desktop|true | DIFFERENT | 2.47% | http://127.0.0.1:3001/lab/reports |
| lab_manager|Reports|light|mobile|false | DIFFERENT | —% | Screenshot dimensions differ. |
| lab_manager|Reports|light|mobile|true | DIFFERENT | 6.35% | http://127.0.0.1:3001/lab/reports |
| lab_manager|Reports|dark|mobile|false | DIFFERENT | —% | Screenshot dimensions differ. |
| lab_manager|Reports|dark|mobile|true | DIFFERENT | 6.65% | http://127.0.0.1:3001/lab/reports |
| lab_manager|Referring Doctors|light|desktop|false | DIFFERENT | 5.29% | http://127.0.0.1:3001/lab/referring-doctors |
| lab_manager|Referring Doctors|light|desktop|true | DIFFERENT | 3.89% | http://127.0.0.1:3001/lab/referring-doctors |
| lab_manager|Referring Doctors|dark|desktop|false | DIFFERENT | 5.99% | http://127.0.0.1:3001/lab/referring-doctors |
| lab_manager|Referring Doctors|dark|desktop|true | DIFFERENT | 4.66% | http://127.0.0.1:3001/lab/referring-doctors |
| lab_manager|Referring Doctors|light|mobile|false | DIFFERENT | —% | Screenshot dimensions differ. |
| lab_manager|Referring Doctors|light|mobile|true | DIFFERENT | —% | Screenshot dimensions differ. |
| lab_manager|Referring Doctors|dark|mobile|false | DIFFERENT | —% | Screenshot dimensions differ. |
| lab_manager|Referring Doctors|dark|mobile|true | DIFFERENT | —% | Screenshot dimensions differ. |
| lab_manager|Reagent Stock|light|desktop|false | DIFFERENT | 4.69% | http://127.0.0.1:3001/lab/reagent-stock |
| lab_manager|Reagent Stock|light|desktop|true | DIFFERENT | 3.28% | http://127.0.0.1:3001/lab/reagent-stock |
| lab_manager|Reagent Stock|dark|desktop|false | DIFFERENT | 5.68% | http://127.0.0.1:3001/lab/reagent-stock |
| lab_manager|Reagent Stock|dark|desktop|true | DIFFERENT | 4.34% | http://127.0.0.1:3001/lab/reagent-stock |
| lab_manager|Reagent Stock|light|mobile|false | DIFFERENT | —% | Screenshot dimensions differ. |
| lab_manager|Reagent Stock|light|mobile|true | DIFFERENT | —% | Screenshot dimensions differ. |
| lab_manager|Reagent Stock|dark|mobile|false | DIFFERENT | —% | Screenshot dimensions differ. |
| lab_manager|Reagent Stock|dark|mobile|true | DIFFERENT | —% | Screenshot dimensions differ. |
| lab_manager|Help|light|desktop|false | DIFFERENT | 3.88% | http://127.0.0.1:3001/lab/help |
| lab_manager|Help|light|desktop|true | DIFFERENT | 2.32% | http://127.0.0.1:3001/lab/help |
| lab_manager|Help|dark|desktop|false | DIFFERENT | 4.21% | http://127.0.0.1:3001/lab/help |
| lab_manager|Help|dark|desktop|true | DIFFERENT | 2.67% | http://127.0.0.1:3001/lab/help |
| lab_manager|Help|light|mobile|false | DIFFERENT | —% | Screenshot dimensions differ. |
| lab_manager|Help|light|mobile|true | DIFFERENT | 9.79% | http://127.0.0.1:3001/lab/help |
| lab_manager|Help|dark|mobile|false | DIFFERENT | —% | Screenshot dimensions differ. |
| lab_manager|Help|dark|mobile|true | DIFFERENT | 10.89% | http://127.0.0.1:3001/lab/help |
| receptionist|Dashboard|light|desktop|false | DIFFERENT | 5.14% | http://127.0.0.1:3001/lab |
| receptionist|Dashboard|light|desktop|true | DIFFERENT | 3.81% | http://127.0.0.1:3001/lab |
| receptionist|Dashboard|dark|desktop|false | DIFFERENT | 7.78% | http://127.0.0.1:3001/lab |
| receptionist|Dashboard|dark|desktop|true | DIFFERENT | 7.2% | http://127.0.0.1:3001/lab |
| receptionist|Dashboard|light|mobile|false | DIFFERENT | —% | Screenshot dimensions differ. |
| receptionist|Dashboard|light|mobile|true | DIFFERENT | —% | Screenshot dimensions differ. |
| receptionist|Dashboard|dark|mobile|false | DIFFERENT | —% | Screenshot dimensions differ. |
| receptionist|Dashboard|dark|mobile|true | DIFFERENT | —% | Screenshot dimensions differ. |
| receptionist|Test Billing|light|desktop|false | DIFFERENT | 8.77% | http://127.0.0.1:3001/lab/test-billing |
| receptionist|Test Billing|light|desktop|true | DIFFERENT | 7.47% | http://127.0.0.1:3001/lab/test-billing |
| receptionist|Test Billing|dark|desktop|false | DIFFERENT | 10.29% | http://127.0.0.1:3001/lab/test-billing |
| receptionist|Test Billing|dark|desktop|true | DIFFERENT | 9.16% | http://127.0.0.1:3001/lab/test-billing |
| receptionist|Test Billing|light|mobile|false | DIFFERENT | —% | Screenshot dimensions differ. |
| receptionist|Test Billing|light|mobile|true | DIFFERENT | —% | Screenshot dimensions differ. |
| receptionist|Test Billing|dark|mobile|false | DIFFERENT | —% | Screenshot dimensions differ. |
| receptionist|Test Billing|dark|mobile|true | DIFFERENT | —% | Screenshot dimensions differ. |
| receptionist|Patients|light|desktop|false | DIFFERENT | 4.75% | http://127.0.0.1:3001/lab/patients |
| receptionist|Patients|light|desktop|true | DIFFERENT | 3.52% | http://127.0.0.1:3001/lab/patients |
| receptionist|Patients|dark|desktop|false | DIFFERENT | 6.17% | http://127.0.0.1:3001/lab/patients |
| receptionist|Patients|dark|desktop|true | DIFFERENT | 5.14% | http://127.0.0.1:3001/lab/patients |
| receptionist|Patients|light|mobile|false | DIFFERENT | —% | Screenshot dimensions differ. |
| receptionist|Patients|light|mobile|true | DIFFERENT | —% | Screenshot dimensions differ. |
| receptionist|Patients|dark|mobile|false | DIFFERENT | —% | Screenshot dimensions differ. |
| receptionist|Patients|dark|mobile|true | DIFFERENT | —% | Screenshot dimensions differ. |
| receptionist|Samples|light|desktop|false | DIFFERENT | 2.77% | http://127.0.0.1:3001/lab/samples |
| receptionist|Samples|light|desktop|true | DIFFERENT | 1.44% | http://127.0.0.1:3001/lab/samples |
| receptionist|Samples|dark|desktop|false | DIFFERENT | 6.46% | http://127.0.0.1:3001/lab/samples |
| receptionist|Samples|dark|desktop|true | DIFFERENT | 5.86% | http://127.0.0.1:3001/lab/samples |
| receptionist|Samples|light|mobile|false | DIFFERENT | —% | Screenshot dimensions differ. |
| receptionist|Samples|light|mobile|true | DIFFERENT | 5.96% | http://127.0.0.1:3001/lab/samples |
| receptionist|Samples|dark|mobile|false | DIFFERENT | —% | Screenshot dimensions differ. |
| receptionist|Samples|dark|mobile|true | DIFFERENT | 20.42% | http://127.0.0.1:3001/lab/samples |
| receptionist|Invoice History|light|desktop|false | DIFFERENT | 3.53% | http://127.0.0.1:3001/lab/invoice-history |
| receptionist|Invoice History|light|desktop|true | DIFFERENT | 2.17% | http://127.0.0.1:3001/lab/invoice-history |
| receptionist|Invoice History|dark|desktop|false | DIFFERENT | 4.08% | http://127.0.0.1:3001/lab/invoice-history |
| receptionist|Invoice History|dark|desktop|true | DIFFERENT | 2.79% | http://127.0.0.1:3001/lab/invoice-history |
| receptionist|Invoice History|light|mobile|false | DIFFERENT | —% | Screenshot dimensions differ. |
| receptionist|Invoice History|light|mobile|true | DIFFERENT | 5.96% | http://127.0.0.1:3001/lab/invoice-history |
| receptionist|Invoice History|dark|mobile|false | DIFFERENT | —% | Screenshot dimensions differ. |
| receptionist|Invoice History|dark|mobile|true | DIFFERENT | 6.3% | http://127.0.0.1:3001/lab/invoice-history |
| receptionist|My Print Requests|light|desktop|false | DIFFERENT | 2.82% | http://127.0.0.1:3001/lab/my-print-requests |
| receptionist|My Print Requests|light|desktop|true | DIFFERENT | 1.46% | http://127.0.0.1:3001/lab/my-print-requests |
| receptionist|My Print Requests|dark|desktop|false | DIFFERENT | 3% | http://127.0.0.1:3001/lab/my-print-requests |
| receptionist|My Print Requests|dark|desktop|true | DIFFERENT | 1.66% | http://127.0.0.1:3001/lab/my-print-requests |
| receptionist|My Print Requests|light|mobile|false | DIFFERENT | —% | Screenshot dimensions differ. |
| receptionist|My Print Requests|light|mobile|true | DIFFERENT | 6.09% | http://127.0.0.1:3001/lab/my-print-requests |
| receptionist|My Print Requests|dark|mobile|false | DIFFERENT | —% | Screenshot dimensions differ. |
| receptionist|My Print Requests|dark|mobile|true | DIFFERENT | 6.24% | http://127.0.0.1:3001/lab/my-print-requests |
| receptionist|Help|light|desktop|false | DIFFERENT | 3.7% | http://127.0.0.1:3001/lab/help |
| receptionist|Help|light|desktop|true | DIFFERENT | 2.29% | http://127.0.0.1:3001/lab/help |
| receptionist|Help|dark|desktop|false | DIFFERENT | 4.02% | http://127.0.0.1:3001/lab/help |
| receptionist|Help|dark|desktop|true | DIFFERENT | 2.63% | http://127.0.0.1:3001/lab/help |
| receptionist|Help|light|mobile|false | DIFFERENT | —% | Screenshot dimensions differ. |
| receptionist|Help|light|mobile|true | DIFFERENT | 9.58% | http://127.0.0.1:3001/lab/help |
| receptionist|Help|dark|mobile|false | DIFFERENT | —% | Screenshot dimensions differ. |
| receptionist|Help|dark|mobile|true | DIFFERENT | 10.68% | http://127.0.0.1:3001/lab/help |
| technician|Dashboard|light|desktop|false | DIFFERENT | 4.58% | http://127.0.0.1:3001/lab |
| technician|Dashboard|light|desktop|true | DIFFERENT | 3.57% | http://127.0.0.1:3001/lab |
| technician|Dashboard|dark|desktop|false | DIFFERENT | 7.01% | http://127.0.0.1:3001/lab |
| technician|Dashboard|dark|desktop|true | DIFFERENT | 6.85% | http://127.0.0.1:3001/lab |
| technician|Dashboard|light|mobile|false | DIFFERENT | —% | Screenshot dimensions differ. |
| technician|Dashboard|light|mobile|true | DIFFERENT | —% | Screenshot dimensions differ. |
| technician|Dashboard|dark|mobile|false | DIFFERENT | —% | Screenshot dimensions differ. |
| technician|Dashboard|dark|mobile|true | DIFFERENT | —% | Screenshot dimensions differ. |
| technician|Samples|light|desktop|false | DIFFERENT | 2.81% | http://127.0.0.1:3001/lab/samples |
| technician|Samples|light|desktop|true | DIFFERENT | 1.68% | http://127.0.0.1:3001/lab/samples |
| technician|Samples|dark|desktop|false | DIFFERENT | 6.5% | http://127.0.0.1:3001/lab/samples |
| technician|Samples|dark|desktop|true | DIFFERENT | 6.12% | http://127.0.0.1:3001/lab/samples |
| technician|Samples|light|mobile|false | DIFFERENT | —% | Screenshot dimensions differ. |
| technician|Samples|light|mobile|true | DIFFERENT | 6.67% | http://127.0.0.1:3001/lab/samples |
| technician|Samples|dark|mobile|false | DIFFERENT | —% | Screenshot dimensions differ. |
| technician|Samples|dark|mobile|true | DIFFERENT | 19.41% | http://127.0.0.1:3001/lab/samples |
| technician|Reports|light|desktop|false | DIFFERENT | 2.59% | http://127.0.0.1:3001/lab/reports |
| technician|Reports|light|desktop|true | DIFFERENT | 1.51% | http://127.0.0.1:3001/lab/reports |
| technician|Reports|dark|desktop|false | DIFFERENT | 3.36% | http://127.0.0.1:3001/lab/reports |
| technician|Reports|dark|desktop|true | DIFFERENT | 2.35% | http://127.0.0.1:3001/lab/reports |
| technician|Reports|light|mobile|false | DIFFERENT | —% | Screenshot dimensions differ. |
| technician|Reports|light|mobile|true | DIFFERENT | 5.26% | http://127.0.0.1:3001/lab/reports |
| technician|Reports|dark|mobile|false | DIFFERENT | —% | Screenshot dimensions differ. |
| technician|Reports|dark|mobile|true | DIFFERENT | 5.56% | http://127.0.0.1:3001/lab/reports |
| technician|Help|light|desktop|false | DIFFERENT | 3.32% | http://127.0.0.1:3001/lab/help |
| technician|Help|light|desktop|true | DIFFERENT | 2.22% | http://127.0.0.1:3001/lab/help |
| technician|Help|dark|desktop|false | DIFFERENT | 3.65% | http://127.0.0.1:3001/lab/help |
| technician|Help|dark|desktop|true | DIFFERENT | 2.56% | http://127.0.0.1:3001/lab/help |
| technician|Help|light|mobile|false | DIFFERENT | —% | Screenshot dimensions differ. |
| technician|Help|light|mobile|true | DIFFERENT | 8.65% | http://127.0.0.1:3001/lab/help |
| technician|Help|dark|mobile|false | DIFFERENT | —% | Screenshot dimensions differ. |
| technician|Help|dark|mobile|true | DIFFERENT | 9.75% | http://127.0.0.1:3001/lab/help |
| billing_staff|Dashboard|light|desktop|false | DIFFERENT | —% | Screenshot dimensions differ. |
| billing_staff|Dashboard|light|desktop|true | DIFFERENT | 6.14% | http://127.0.0.1:3001/lab |
| billing_staff|Dashboard|dark|desktop|false | DIFFERENT | —% | Screenshot dimensions differ. |
| billing_staff|Dashboard|dark|desktop|true | DIFFERENT | 9.46% | http://127.0.0.1:3001/lab |
| billing_staff|Dashboard|light|mobile|false | DIFFERENT | —% | Screenshot dimensions differ. |
| billing_staff|Dashboard|light|mobile|true | DIFFERENT | —% | Screenshot dimensions differ. |
| billing_staff|Dashboard|dark|mobile|false | DIFFERENT | —% | Screenshot dimensions differ. |
| billing_staff|Dashboard|dark|mobile|true | DIFFERENT | —% | Screenshot dimensions differ. |
| billing_staff|Invoice History|light|desktop|false | DIFFERENT | 2.84% | http://127.0.0.1:3001/lab/invoice-history |
| billing_staff|Invoice History|light|desktop|true | DIFFERENT | 1.68% | http://127.0.0.1:3001/lab/invoice-history |
| billing_staff|Invoice History|dark|desktop|false | DIFFERENT | 3.34% | http://127.0.0.1:3001/lab/invoice-history |
| billing_staff|Invoice History|dark|desktop|true | DIFFERENT | 2.23% | http://127.0.0.1:3001/lab/invoice-history |
| billing_staff|Invoice History|light|mobile|false | DIFFERENT | —% | Screenshot dimensions differ. |
| billing_staff|Invoice History|light|mobile|true | DIFFERENT | 6% | http://127.0.0.1:3001/lab/invoice-history |
| billing_staff|Invoice History|dark|mobile|false | DIFFERENT | —% | Screenshot dimensions differ. |
| billing_staff|Invoice History|dark|mobile|true | DIFFERENT | 6.22% | http://127.0.0.1:3001/lab/invoice-history |
| billing_staff|Patients|light|desktop|false | DIFFERENT | 3.18% | http://127.0.0.1:3001/lab/patients |
| billing_staff|Patients|light|desktop|true | DIFFERENT | 2.66% | http://127.0.0.1:3001/lab/patients |
| billing_staff|Patients|dark|desktop|false | DIFFERENT | 4.54% | http://127.0.0.1:3001/lab/patients |
| billing_staff|Patients|dark|desktop|true | DIFFERENT | 4.23% | http://127.0.0.1:3001/lab/patients |
| billing_staff|Patients|light|mobile|false | DIFFERENT | —% | Screenshot dimensions differ. |
| billing_staff|Patients|light|mobile|true | DIFFERENT | —% | Screenshot dimensions differ. |
| billing_staff|Patients|dark|mobile|false | DIFFERENT | —% | Screenshot dimensions differ. |
| billing_staff|Patients|dark|mobile|true | DIFFERENT | —% | Screenshot dimensions differ. |
| billing_staff|Expenses|light|desktop|false | DIFFERENT | 4.69% | http://127.0.0.1:3001/lab/expenses |
| billing_staff|Expenses|light|desktop|true | DIFFERENT | 3.59% | http://127.0.0.1:3001/lab/expenses |
| billing_staff|Expenses|dark|desktop|false | DIFFERENT | 5.4% | http://127.0.0.1:3001/lab/expenses |
| billing_staff|Expenses|dark|desktop|true | DIFFERENT | 4.35% | http://127.0.0.1:3001/lab/expenses |
| billing_staff|Expenses|light|mobile|false | DIFFERENT | —% | Screenshot dimensions differ. |
| billing_staff|Expenses|light|mobile|true | DIFFERENT | —% | Screenshot dimensions differ. |
| billing_staff|Expenses|dark|mobile|false | DIFFERENT | —% | Screenshot dimensions differ. |
| billing_staff|Expenses|dark|mobile|true | DIFFERENT | —% | Screenshot dimensions differ. |
| billing_staff|Analytics|light|desktop|false | DIFFERENT | 4.83% | http://127.0.0.1:3001/lab/analytics |
| billing_staff|Analytics|light|desktop|true | DIFFERENT | 3.77% | http://127.0.0.1:3001/lab/analytics |
| billing_staff|Analytics|dark|desktop|false | DIFFERENT | 12.12% | http://127.0.0.1:3001/lab/analytics |
| billing_staff|Analytics|dark|desktop|true | DIFFERENT | 11.93% | http://127.0.0.1:3001/lab/analytics |
| billing_staff|Analytics|light|mobile|false | DIFFERENT | —% | Screenshot dimensions differ. |
| billing_staff|Analytics|light|mobile|true | DIFFERENT | —% | Screenshot dimensions differ. |
| billing_staff|Analytics|dark|mobile|false | DIFFERENT | —% | Screenshot dimensions differ. |
| billing_staff|Analytics|dark|mobile|true | DIFFERENT | —% | Screenshot dimensions differ. |
| billing_staff|Help|light|desktop|false | DIFFERENT | 3.54% | http://127.0.0.1:3001/lab/help |
| billing_staff|Help|light|desktop|true | DIFFERENT | 2.26% | http://127.0.0.1:3001/lab/help |
| billing_staff|Help|dark|desktop|false | DIFFERENT | 3.86% | http://127.0.0.1:3001/lab/help |
| billing_staff|Help|dark|desktop|true | DIFFERENT | 2.61% | http://127.0.0.1:3001/lab/help |
| billing_staff|Help|light|mobile|false | DIFFERENT | —% | Screenshot dimensions differ. |
| billing_staff|Help|light|mobile|true | DIFFERENT | 8.96% | http://127.0.0.1:3001/lab/help |
| billing_staff|Help|dark|mobile|false | DIFFERENT | —% | Screenshot dimensions differ. |
| billing_staff|Help|dark|mobile|true | DIFFERENT | 10.05% | http://127.0.0.1:3001/lab/help |
| reporting_doctor|Dashboard|light|desktop|false | DIFFERENT | 17.63% | http://127.0.0.1:3001/doctor |
| reporting_doctor|Dashboard|light|desktop|true | DIFFERENT | 8.2% | http://127.0.0.1:3001/doctor |
| reporting_doctor|Dashboard|dark|desktop|false | DIFFERENT | 97.61% | http://127.0.0.1:3001/doctor |
| reporting_doctor|Dashboard|dark|desktop|true | DIFFERENT | 97.88% | http://127.0.0.1:3001/doctor |
| reporting_doctor|Dashboard|light|mobile|false | DIFFERENT | —% | Screenshot dimensions differ. |
| reporting_doctor|Dashboard|light|mobile|true | DIFFERENT | —% | Screenshot dimensions differ. |
| reporting_doctor|Dashboard|dark|mobile|false | DIFFERENT | —% | Screenshot dimensions differ. |
| reporting_doctor|Dashboard|dark|mobile|true | DIFFERENT | —% | Screenshot dimensions differ. |
| reporting_doctor|Reports|light|desktop|false | DIFFERENT | 2.66% | http://127.0.0.1:3001/lab/reports |
| reporting_doctor|Reports|light|desktop|true | DIFFERENT | 1.6% | http://127.0.0.1:3001/lab/reports |
| reporting_doctor|Reports|dark|desktop|false | DIFFERENT | 3.41% | http://127.0.0.1:3001/lab/reports |
| reporting_doctor|Reports|dark|desktop|true | DIFFERENT | 2.41% | http://127.0.0.1:3001/lab/reports |
| reporting_doctor|Reports|light|mobile|false | DIFFERENT | —% | Screenshot dimensions differ. |
| reporting_doctor|Reports|light|mobile|true | DIFFERENT | 6% | http://127.0.0.1:3001/lab/reports |
| reporting_doctor|Reports|dark|mobile|false | DIFFERENT | —% | Screenshot dimensions differ. |
| reporting_doctor|Reports|dark|mobile|true | DIFFERENT | 6.18% | http://127.0.0.1:3001/lab/reports |
| reporting_doctor|Patients|light|desktop|false | DIFFERENT | 2.99% | http://127.0.0.1:3001/lab/patients |
| reporting_doctor|Patients|light|desktop|true | DIFFERENT | 2.63% | http://127.0.0.1:3001/lab/patients |
| reporting_doctor|Patients|dark|desktop|false | DIFFERENT | 4.35% | http://127.0.0.1:3001/lab/patients |
| reporting_doctor|Patients|dark|desktop|true | DIFFERENT | 4.19% | http://127.0.0.1:3001/lab/patients |
| reporting_doctor|Patients|light|mobile|false | DIFFERENT | —% | Screenshot dimensions differ. |
| reporting_doctor|Patients|light|mobile|true | DIFFERENT | —% | Screenshot dimensions differ. |
| reporting_doctor|Patients|dark|mobile|false | DIFFERENT | —% | Screenshot dimensions differ. |
| reporting_doctor|Patients|dark|mobile|true | DIFFERENT | —% | Screenshot dimensions differ. |
| reporting_doctor|Help|light|desktop|false | DIFFERENT | 3.33% | http://127.0.0.1:3001/lab/help |
| reporting_doctor|Help|light|desktop|true | DIFFERENT | 2.22% | http://127.0.0.1:3001/lab/help |
| reporting_doctor|Help|dark|desktop|false | DIFFERENT | 3.65% | http://127.0.0.1:3001/lab/help |
| reporting_doctor|Help|dark|desktop|true | DIFFERENT | 2.57% | http://127.0.0.1:3001/lab/help |
| reporting_doctor|Help|light|mobile|false | DIFFERENT | —% | Screenshot dimensions differ. |
| reporting_doctor|Help|light|mobile|true | DIFFERENT | 8.68% | http://127.0.0.1:3001/lab/help |
| reporting_doctor|Help|dark|mobile|false | DIFFERENT | —% | Screenshot dimensions differ. |
| reporting_doctor|Help|dark|mobile|true | DIFFERENT | 9.77% | http://127.0.0.1:3001/lab/help |
| patient|My Reports|light|desktop|false | DIFFERENT | 15.24% | http://127.0.0.1:3001/portal |
| patient|My Reports|light|desktop|true | DIFFERENT | 5.48% | http://127.0.0.1:3001/portal |
| patient|My Reports|dark|desktop|false | DIFFERENT | 83.38% | http://127.0.0.1:3001/portal |
| patient|My Reports|dark|desktop|true | DIFFERENT | 83.64% | http://127.0.0.1:3001/portal |
| patient|My Reports|light|mobile|false | DIFFERENT | —% | Screenshot dimensions differ. |
| patient|My Reports|light|mobile|true | DIFFERENT | 17.87% | http://127.0.0.1:3001/portal |
| patient|My Reports|dark|mobile|false | DIFFERENT | —% | Screenshot dimensions differ. |
| patient|My Reports|dark|mobile|true | DIFFERENT | 66.19% | http://127.0.0.1:3001/portal |
| patient|Help|light|desktop|false | DIFFERENT | 15.61% | http://127.0.0.1:3001/portal/help |
| patient|Help|light|desktop|true | DIFFERENT | 5.83% | http://127.0.0.1:3001/portal/help |
| patient|Help|dark|desktop|false | DIFFERENT | 76.13% | http://127.0.0.1:3001/portal/help |
| patient|Help|dark|desktop|true | DIFFERENT | 76.26% | http://127.0.0.1:3001/portal/help |
| patient|Help|light|mobile|false | DIFFERENT | 54.32% | http://127.0.0.1:3001/portal/help |
| patient|Help|light|mobile|true | DIFFERENT | 19.71% | http://127.0.0.1:3001/portal/help |
| patient|Help|dark|mobile|false | DIFFERENT | 61.01% | http://127.0.0.1:3001/portal/help |
| patient|Help|dark|mobile|true | DIFFERENT | 46.38% | http://127.0.0.1:3001/portal/help |
| developer|Demo | MISSING | —% | No application route. |
| developer|login|light|desktop | DIFFERENT | 7.28% |  |
| lab_admin|login|light|desktop | DIFFERENT | 7.28% |  |
| lab_manager|login|light|desktop | DIFFERENT | 7.28% |  |
| receptionist|login|light|desktop | DIFFERENT | 7.28% |  |
| technician|login|light|desktop | DIFFERENT | 7.28% |  |
| billing_staff|login|light|desktop | DIFFERENT | 7.28% |  |
| patient|login|light|desktop | DIFFERENT | 7.23% |  |
| reporting_doctor|login|light|desktop | DIFFERENT | 7.28% |  |

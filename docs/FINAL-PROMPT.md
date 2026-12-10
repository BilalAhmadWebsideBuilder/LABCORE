# LABCORE — FIX EVERYTHING (written from 41 real screenshots of the current build)

Attach to your agent: `CamScanner_12-05-2026_18_49.pdf` (the screenshots, "SHOTS" below, page numbers = PDF pages), `labcore-workspace-v3.html` (visual target), `Laboratory_Management_System_Complete_Requirements.pdf` (the feature spec), and these files: `TestBillingView.tsx`, `billing.css`, `ReceiptTemplates.tsx`, `receipt.css`, `demo-data.ts`, `permissions.ts`, `migration-sketch.sql`.

You are fixing **LabCore** (Next.js App Router, TypeScript, Supabase) for **real customers**. The screenshots show that parts of the app look right (sidebar, header with bell/avatar, tick-box page picker, modals) but many pages are broken, inconsistent or unfinished. **The Test Billing page is the worst and is priority #1.**

## Rules
1. Inspect the real code first; reuse existing server actions, RPCs, memberships, `page_grants`, `roles_permissions`. Extend; do not rewrite working parts.
2. Never weaken a security check. Never fake success; show the real error. No secrets in code. No plain passwords.
3. Follow the look of `labcore-workspace-v3.html` (same structure, emoji icons) with the current teal/navy logo palette already in the app.
4. Work in the order below. After each task: run lint + typecheck, **open the page in the browser at 1366×768 and 390×844**, compare with the SHOTS and the prototype, commit. Keep `PROGRESS.md` honest: VERIFIED (ran it) / SEEN IN CODE ONLY / NEEDS DEPLOYMENT. Never mark a task done without a screenshot.
5. Do not ask questions; decide, and log decisions in `DECISIONS.md`.

---

## FINDINGS (what the screenshots show)

### Test Billing (SHOTS p35–39) — broken
- **B1 Cart is cut off / unreachable.** The cart is taller than the screen: its top (patient) is hidden under the sticky header and "Complete bill" is below the fold; the page scrolls but the sticky cart does not (p35, p37). Needs `max-height: calc(100vh - header) ; overflow:auto`.
- **B2 Cart lines are jammed.** Test name and price touch ("Thyroid Stimulating Hormone (TSH)PKR 1,200"), centered table header "Test / Price", ✕ buttons collide (p35–37). No quantity controls.
- **B3 No patient workflow.** Only an unlabeled select "Patient DEMO-P01 · Ayesha Khan". No search, no "New patient", none of the required fields (age/DOB, gender, address, email, category Walk-in/Referred, clinical info, registration date/time).
- **B4 Missing required features from the PDF:** Add-to-Cart button, test short description, department list incomplete (**only Hematology, Biochemistry, Immunology, Clinical Pathology; Microbiology and Serology missing**), tests not grouped by department, no quantity, discount not permission-gated, no Paid/Partially Paid/Unpaid status shown, no receipt preview/print after completing.
- **B5 Wrong/odd data.** Every test card shows "laboratory" as sample type ("DEMO-CBC · Hematology · laboratory"); Tests page shows **Sample type = Blood for every test, even Urine Routine Examination** (p34); **every test has TAT 4 h** (TSH should be ~24 h). Amount paid shows "3550" auto-filled while its label says "blank = full" and shows 0 with an empty cart (p36–38).
- **B6 Unstyled controls.** "All sample types ▾" and "Sort: name ▾" look like plain text, not inputs; the search placeholder is truncated ("Search tests by name or cod").
- **B7 Only 5 demo tests** so the page cannot be properly tested.

### Numbers do not agree with each other (SHOTS p16–18, 26–27, 31, 40–41)
- **N1** Dashboard **Receivables = PKR 1,500**, Analytics **Outstanding = 0**, but Invoice History and Patients show only **one invoice due: PKR 500** (Hamza Ali). Three different numbers for the same thing.
- **N2** Dashboard "Invoices 0" while 3 invoices exist (all dated 12/1/2026). If it means "today", label it "Invoices today".
- **N3** Dashboard **"Revenue by department: No sales yet"** while Analytics shows **Revenue 4,450** → the aggregation ignores invoice items (department missing on demo invoice lines).
- **N4** Collections chart: bars labelled "0 0 4.5k 0 0 0 0", "Best day 1 Tue" (unclear). All demo invoices sit on one day (Dec 1) so charts look empty.
- **N5** Analytics amounts have no currency; Dashboard uses "PKR". Dates are US style (12/1/2026): use `01 Dec 2026`.

### Demo data does not cover every section (SHOTS p21, 23, 25, 28–29, 31, 33–34)
- Loaded: 4 departments, 5 tests, 3 patients, 3 invoices, 2 expenses, 2 doctors, 5 samples (all "collected").
- **Empty even after "Demo data loaded": Reagent Stock (p23), Reports (p28–29), stock alerts (p40), bell notifications (p16: "0 alerts" while 5 samples are pending), Print requests, stock movements.**
- Patients have no age/gender ("–", p31). Demo names carry a "[Demo]" text prefix and codes "DEMO-…" (keep the unique `DEMO-` code prefix, but show a small **Demo** badge instead of text prefixes).
- The Settings button says "Demo data loaded" (disabled look) and "Remove demo data" works; keep both safe and repeatable.

### Samples page (SHOTS p1–5)
- **S1** Every card is a tall raw form: "Unassigned technician ▾", "Unassigned doctor ▾ [Assign]", "collected ▾", "Reason if rejecting [input]", [Update]. Ugly, repetitive, hides the information.
- **S2** Long hash IDs ("S-1C3844FB2EAA40"). Use short, human sample codes/barcodes (e.g. `S-000123`) with the long id kept internally.
- **S3** Big empty white blocks appear in the Processing/Done columns while scrolling (p1–4): find and fix the CSS/stacking bug.
- **S4** Status select allows jumping to any state; should only move forward with allowed transitions; rejection needs a reason in a small dialog.

### Settings, identity, receipts (SHOTS p8–9)
- **I1** Lab Admin can edit **lab name, city, phone, email, address, logo** → must be **read-only for the Lab Admin** (only the Super Admin/Developer edits protected identity).
- **I2** The default logo is the **Next.js "N" icon**. Use the LabCore logo as the platform fallback.
- **I3** Only a "Receipt format" select and a single "Receipt footer" text box. Needs the real **Receipt Settings** section with three template previews, active-template choice, allowed print formats, structured footer.
- **I4** Native file input is unstyled ("Lab logo (PNG or JPG)Choose File No file chosen", no spacing); fields touch the card edge; currency/timezone are plain text boxes.

### Dashboard (SHOTS p40–41) and Analytics (p16–18)
- **D1** Seven cards render as **6 + 1 orphan**; PDF requires **4 + 3**, slightly bigger.
- **D2** Collections, Revenue by Department and Sample Pipeline are still on the Dashboard; PDF requires them on **Analytics**, which currently has only 8 plain number cards and a big empty area.
- **D3** "Recent invoices" table is cut off with a horizontal scrollbar (p40).
- **D4** Stock alerts card is empty because there is no reagent data.

### Permissions and users (SHOTS p13–15)
- **U1** Add User modal has page tick boxes (good) but **no View/Add/Edit/Delete/Manage permission matrix**, and no Price Management control. The picker lists "Appointments" and "Scheduling" pages that are not in the prototype: confirm they really exist.
- **U2** Users table shows no email column; Phone is "–" for everyone; an entry **"Invited staff — Lab Admin — 20 pages"** looks like a stray/pending invite with full admin rights: investigate and explain.
- **U3** Role select shows lowercase "receptionist".

### Reagent stock, doctors, patients, small items
- **R1** Add Reagent modal has **no Quantity / opening stock** field and there is no "Receive stock" or "Adjust stock" action, so quantities can never change (p22–23).
- **P1** Add Patient modal lacks address, email, referring doctor, category, clinical info, patient ID display (p30). Patient detail shows Age/Gender "–"; the balance row is cramped: the "Due PKR 500" badge is clipped, a bare "500" input floats next to "Receive payment" (p31). Search placeholder truncated ("Search patients by name, I").
- **P2** Invoice History action buttons are different sizes ("Request print" bigger); an expanded "Record payment" row breaks the layout and wraps invoice numbers onto two lines (p26–27).
- **X1** Repeated heading: every page shows an eyebrow **"LABORATORY WORKSPACE"** (also "LABORATORY RECORDS", "LABORATORY SETUP") above its title, and the header shows the subtitle **"Laboratory workspace"** under the lab name. Remove all of these (keep the page names).
- **X2** Cards have no inner padding on several pages: card titles ("Help and support", "Trash Bin", "My print requests", "Invoice history", "Reports", "Print request queue", "Lab profile") sit on the very edge of the card, content touches borders (p6, 7, 10, 12, 26, 28).
- **X3** Help page text says "Do not enter real patient information in this demo" and shows a developer checklist ("Apply the numbered SQL migrations in docs/DATABASE.md…"). Customer-facing Help must not contain developer/demo instructions: replace with real help (how billing → samples → results → reports works, contact/support, shortcuts).
- **X4** Bell shows "0 alert(s)" although 5 samples are pending; it must include samples waiting, reports to verify, print requests and stock (by permission).
- **X5** A clipped stray dash/element at the very bottom of the sidebar (p7, 10, 12): check the sidebar footer.
- **X6** Print Requests loading state shows empty skeleton cards with no title (p11).

---

## TASKS (in this order)

### TASK 1 — Rebuild Test Billing (P0)
1. Use `TestBillingView.tsx` + `billing.css` as the UI. Put them in `src/components/billing/` and replace the current page body. Keep its props contract; wire it to real data:
   - `tests`/`departments`: from the database, **grouped by department**, with name, code, price, **report time**, sample type, short description. `departments` must include every department of the lab (Microbiology, Serology, …).
   - `patients`: search server-side (limit 20) when a lab has many patients; `doctors`: referring doctors.
   - `canDiscount` ← permission `billing.discount`; `canRegisterPatient` ← `patients.add`; `template`/`allowedFormats` ← Receipt Settings (Task 3).
   - `onComplete` → **one atomic server action/RPC** (`complete_bill`): validates permissions server-side; registers the new patient if needed (all fields stored); recomputes every price and total from the database (never trusts the browser), applies the discount only if permitted, creates a **race-safe unique invoice number per lab**, invoice + items (with department) + payment, **issues the tests** (creates samples/work orders with short sample codes and pending reports), updates patient balance and history; returns `{ ok:true, receipt }` (a full `ReceiptData` built with the lab's protected identity) or `{ ok:false, error }` with a clear message.
2. Fix the cart overflow (B1): the cart card is sticky with its own scroll, and the page works at 1366×768 and 390 px (cart under the tests).
3. After completion the receipt opens in a dialog with Preview and Print buttons for the formats allowed by Receipt Settings (uses `ReceiptTemplates.tsx`). Invoices, Patients (history), Samples, Reports and History must show the new bill immediately.
4. Fix B5 data issues at the source (sample types, TAT per test, no "laboratory" as sample type).
5. Acceptance test (record screenshots): demo patient → add CBC + LFT + Urine RE with quantity change → discount (disabled for a user without permission, working for one with it) → pay half → status **Partially Paid** → Complete → receipt shown → print preview → invoice appears in Invoice History with Due amount → Samples shows 3 new samples → Patient history shows the invoice. Also: new patient registered inline, and an attempt to tamper with price/discount in the request is rejected by the server.

### TASK 2 — Make the numbers consistent (P0)
Create one database view/RPC (`lab_financial_summary(lab, from, to)`) and use it for **Dashboard, Analytics, Patients, Invoice History**. Define once: Revenue = paid amount in range; Outstanding/Receivables = sum(total − paid) of non-void invoices; Invoices today vs total labelled clearly; Revenue by department from invoice items. Fix N1–N5 (currency everywhere, `01 Dec 2026` dates). Add a test that seeds known invoices and asserts all screens show the same receivable.

### TASK 3 — Protected identity + Receipt Settings (P0)
Follow `PROMPT-implement-requirements` WP2 and WP5 and `migration-sketch.sql` §3–4:
- Lab Admin Settings shows identity (name, logo, address, city, phone, email) **read-only** with a lock note; Developer edits it in the platform console; database policy + trigger enforce it (test with a direct request).
- LabCore logo as fallback (not the Next.js icon). Style the file input; fix spacing (X2/I4); currency/timezone as selects.
- New **Receipt Settings** section: preview all three templates (`ReceiptTemplates.tsx`), choose active, choose allowed formats (80 mm / A5 / A4), structured footer (terms list, instructions, thank-you, signatory). Remove the single "Receipt footer" box. Receipts take identity from the protected lab record.

### TASK 4 — Demo data that fills every section (P1)
Replace the current loader with `demo-data.ts` (6 departments incl. Microbiology and Serology, 43 tests with correct sample types/prices/report times/descriptions, 6 doctors, 14 patients with age/gender/address, 10 reagents incl. low/out/expiring, 8 expenses, 40 invoices over 30 days with items, payments, samples and reports in mixed states: pending, processing, done, entered, published). Idempotent upsert by `(lab_id, demo_key)`, relative dates, `DEMO-` code prefix only for unique keys, **Demo badge** instead of "[Demo]" text. Loading twice creates no duplicates; Remove deletes only demo rows and never real ones (prove with a real patient + invoice). Every page in the SHOTS must show meaningful data afterwards: Reagent Stock, Reports, stock alerts, bell, Analytics charts.

### TASK 5 — Samples page redesign (P1)
Use the v3 kanban: compact cards (short code, test, patient, collected time, assignee initials) with one primary button per card ("Start processing →", "Mark done →"). Assignment and rejection happen in a small popover/dialog ("Assign…", "Reject…" with required reason). Only valid forward transitions; permission-gated. Fix S3 (white blocks). Add search and a technician filter.

### TASK 6 — Dashboard and Analytics per the PDF (P1)
- Dashboard: **4 + 3** cards (Row 1: Today's Collection, Invoices, Samples in Progress, Reports to Verify; Row 2: Receivables, Low Reagent Stock, Estimated Profit), larger (min-height ≈ 120 px, value 28 px), quick actions in **one** aligned row, stock alerts card, recent invoices (fix D3).
- Analytics: add **Collections (last 7 days), Revenue by Department, Sample Pipeline** (moved from Dashboard) with the animated chart/donut from the prototype, plus the existing metrics, all from database aggregates.
- Bell (X4) and stock alerts share one `stock_alerts` view; bell also lists pending samples, reports to verify, print requests by permission.

### TASK 7 — Permission matrix (P1)
Implement `permissions.ts` + `migration-sketch.sql` §1–2: per-user View/Add/Edit/Delete/Manage by module including **Prices** (Price Management) and `billing.discount`, `reports.verify`, `reports.publish`. Add User/Edit User modal gets the matrix under the page tick boxes (role presets pre-ticked and editable; admins can grant only what they hold). Enforce in RLS and RPCs; test with direct requests (view-only cannot add; add-without-edit cannot update; prices cannot change without `prices.edit`). Resolve U2 (the "Invited staff" admin) and U1 (Appointments/Scheduling pages), add an Email column.

### TASK 8 — Reagent stock, patients, invoices, doctors (P1)
- R1: add **Quantity / opening stock**; "Receive stock" and "Adjust stock" actions writing `stock_movements`; low/out/expiring badges.
- P1: extend Add Patient (address, email, referring doctor, category, clinical info, blood group optional) and detail (age/gender, referred by, history, reports). Fix the balance row; use a proper "Receive payment" form.
- P2: uniform action buttons in Invoice History, tidy "Record payment" as a dialog, no wrapped invoice numbers.
- Fix truncated placeholders; add dd/mm/yyyy style dates everywhere.

### TASK 9 — Headings, spacing, Help (P2)
Remove the eyebrow labels and the header subtitle (X1). One shared Card component with padding 20–22 px and 14–16 px title margin used on **every** page (X2). Rewrite the Help page for real users (X3). Check the sidebar footer (X5) and the loading skeleton (X6). Style all native selects/inputs consistently.

---

## Final report
1. `PROGRESS.md` listing every finding ID (B1…X6) with status and evidence.
2. Exact output of `npm run lint`, `typecheck`, `test`, `build`.
3. Before/after screenshots for: Test Billing (cart with items, new-patient form, receipt dialog), Dashboard (4+3), Analytics (charts), Samples, Settings (read-only identity + Receipt Settings with 3 previews), Add User (permission matrix), Reagent Stock (with data), Help.
4. A VERIFIED / SEEN IN CODE ONLY / NEEDS DEPLOYMENT table with every migration, Edge Function and environment variable I must apply.
Do not mark anything VERIFIED unless you ran it and saw it.

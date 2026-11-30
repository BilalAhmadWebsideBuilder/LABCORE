# LabCore Frontend Completion Report

## What Was Done
- **Design Tokens, Fonts & Layout Shell (Phase 1)**: Copied prototype CSS variables, dark mode tokens, Inter font weights, `html.lg` zoom (`1.15`), collapsible 208px/62px sidebar with emoji navigation, translucent 60px header with rotating toggle arrow, date chip, pulsing notification bell, and account menu with theme/text-size sliders.
- **Login Page (Phase 2)**: Two-column `.login` layout with animated SVG lab hero and quick demo account buttons.
- **Dashboard (Phase 3)**: Real-data Supabase queries for invoices, samples, reports, reagents, and estimated profit RPC (`supabase/migrations/202611300018_estimated_profit_rpc.sql`), rendered with `.st` stat cards, `.qa` quick actions, 7-day `.ch` bar chart, `.dn` donut chart, `.pr` pipeline bars, and `.si` stock alerts.
- **Master-Data CRUD (Phase 4)**: Implemented `CrudTableModal` (`.tb`, `.proto-table`, `.ov/.pap.fm` modal, `.fg` form grid) for Tests, Departments, Referring Doctors, Reagent Stock, and Expenses.
- **Test Billing (Phase 5)**: Replaced the form with the prototype `.bl` (`1fr 370px`) POS layout: search/sample/sort toolbar, department `.chips`, `.tg`/`.tc` selectable test cards, sticky `.cart` with inline `＋ New patient` registration (`createLabInvoice` updated to register atomically), discount/payment/referred-by fields, `.sm` totals, and `.ov/.pap` printable receipt modal.
- **Patients, Samples & Reports (Phase 6)**:
  - **Patients**: `.sp2` split pane with `.pc` list, `.av` avatars, `.kv` details grid, Balance & inline Receive payment form, Invoices table, and `＋ Add Patient` `.ov/.pap.fm` modal.
  - **Samples**: 3-column `.kb`/`.kc`/`.k` Kanban board (Collected 🧫, Processing ⚙️, Done ✅) with role-gated forward buttons and staff assignment.
  - **Reports**: Prototype table with inline result entry, review/publish actions, file attachments, and `View report` `.ov/.pap` modal.
- **Remaining Workspace Pages (Phase 7)**:
  - **Invoice History**: Prototype table with `View receipt` modal, `Print PDF`, `Request reprint`, and inline payment recording.
  - **Print Requests / My Print Requests**: Prototype table queue with `Approve` / `Reject` actions.
  - **Analytics**: `.stats` cards and department revenue `.bar` support.
  - **Settings**: `Lab profile` with live logo upload preview, `.fg` grid, and retention policy.
  - **Trash Bin & Help**: Prototype table with `Restore` buttons and prototype Help copy.
- **Permissions UI (Phase 8)**:
  - **Manage Users**: Search toolbar, `＋ Add User` modal, and `Edit User` modal with `.pks`/`.pk`/`.bx` boxed page-grant checkboxes.
  - **Platform Labs Console**: Developer warning banner, Labs table, and `Create New Lab` modal with `.pks` boxed page picker.
- **Responsive & Print Polish (Phase 9)**: Added prototype `@media (max-width: 900px)`, `@media (max-width: 760px)`, and `@media print` (`.np` hiding) rules in `src/app/globals.css`.

## What Is Left / Notes to Apply
1. **Database Migrations**: Ensure `supabase/migrations/202611300018_estimated_profit_rpc.sql` is applied to your Supabase project (`get_lab_estimated_profit` RPC).
2. **Logo Persistence**: In `SettingsForm`, the logo file picker provides an instant client-side preview; persisting uploaded lab logos to Supabase Storage (`labs.logo_path`) requires a storage bucket + upload action if not already configured.
3. **Platform Lab Page-Grant Persistence**: `CreateLabForm` renders the `.pks` page picker in the UI; `create_lab_with_admin` RPC in `src/app/actions/platform.ts` currently provisions the lab and admin without custom `pageKeys` filtering unless extended in SQL.
4. **Visual Screenshot Pass**: Run `npm run dev` and visually inspect each route against `parity/labcore-workspace-v3.html` in a browser.

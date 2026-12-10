# LABCORE completion checklist

- [ ] Bootstrap a local-only Supabase database and fake role accounts; capture authenticated screenshots.
- [ ] T1 / B1-B7: complete billing UI, patient search, quantity support, atomic secure billing RPC, receipt preview/printing, catalog sample/TAT fields and acceptance tests.
- [ ] T2 / N1-N5: shared financial summary and consistent currency/date/chart metrics across dashboard, analytics, patients and invoices.
- [ ] T3 / I1-I4: protect lab identity, add receipt settings/templates/format authorization, fallback branding and research/field docs.
- [ ] T4 / demo coverage: idempotent demo fixtures for departments, catalog, patients, stock, reports, payments and operational pages; safe removal and tests.
- [ ] T5 / S1-S4: compact sample kanban, short codes, valid forward transitions, assignment/rejection dialogs and search/filter.
- [ ] T6 / D1-D4, X4: dashboard card layout, analytics charts, stock alerts and permission-aware notifications.
- [ ] T7 / U1-U3: per-action permission matrix, enforcement/backfill, user email/invite status and role labels.
- [ ] T8 / R1, P1-P2: reagent stock actions, full patient information/payment UI and invoice history polish.
- [ ] T9 / X1-X3, X5-X6: headings, shared spacing, customer Help, sidebar footer, print-request loading state and responsive/dark-mode polish.
- [ ] Write and run focused pgTAP/Playwright tests; run lint, typecheck, test and build; record exact evidence in PROGRESS.md.
- [ ] Commit completed task groups on fix/restore-v3-look; leave unrelated user changes intact and do not push.

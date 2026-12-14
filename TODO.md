# LABCORE completion checklist

- [x] Keyless database harness, embedded PostgreSQL migrations, and plain-SQL assertions. **VERIFIED by npm run db:migrate and npm test.**
- [x] T1 / B1-B7: billing preview, sticky cart, inline patient UI, receipt templates, quantity/permission wiring, complete_bill v2 migration. **VERIFIED in preview/SQL; real hosted billing needs owner deployment.**
- [x] T2 / N1-N5: shared financial summary and dashboard/analytics/patient/invoice number surfaces. **VERIFIED in embedded SQL and preview.**
- [x] T3 / I1-I4: protected identity, receipt settings, LabCore fallback, and owner SQL. **VERIFIED in migration/preview; hosted RLS needs deployment.**
- [x] T4 / demo coverage: typed 43-test/14-patient/40-invoice fixtures, tagged demo migrations/load/remove SQL. **VERIFIED in preview/data module and embedded SQL.**
- [x] T5 / S1-S4: compact sample board, short codes, forward-transition SQL, rejection/assignment UI. **VERIFIED in preview/embedded SQL.**
- [x] T6 / D1-D4, X4: dashboard 4+3, analytics charts, bell/stock alert data. **VERIFIED in preview.**
- [x] T7 / U1-U3: permission matrix, role backfill, staff email/status, and per-action migration. **VERIFIED in preview/embedded SQL.**
- [x] T8 / R1, P1-P2: reagent receive/adjust, patient split view/balance, invoice history. **VERIFIED in preview/SQL.**
- [x] T9 / X1-X3, X5-X6: headings, spacing, Help, dark/large/mobile preview behavior. **VERIFIED in preview screenshots.**
- [x] 420 preview screenshots across roles/pages/themes/viewports; billing captures regenerated after direct-preview redirect fix.
- [x] Production build proves /preview returns 404 with LABCORE_PREVIEW unset.
- [x] Owner SQL pack, 99_VERIFY.sql, owner checklist, known gaps, README, and environment template written.
- [ ] Hosted Supabase Auth/Edge Functions/real-browser acceptance. **BLOCKED: owner credentials are intentionally not available. Evidence: docs/KNOWN-GAPS.md.**
- [ ] pgTAP hosted suite. **BLOCKED: owner test project required. Embedded plain-SQL suite passed.**
- [x] Commit completed task groups on fix/restore-v3-look; leave unrelated user changes intact and do not push.

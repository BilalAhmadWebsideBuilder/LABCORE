# LabCore implementation decisions

1. The Node-only embedded PostgreSQL package is authoritative for keyless migration and SQL verification.
2. Docker and hosted Supabase were not used or required by the verification harness.
3. Preview routes are enabled only by `LABCORE_PREVIEW=true` in a non-production environment.
4. Existing migrations below `202612100021` are not edited. New repair work uses migrations 021 onward and later migrations.
5. `complete_bill` remains a security-definer compatibility entry point backed by the atomic existing billing implementation.
6. Lab identity edits are protected by role-only server RPC, revoked authenticated UPDATE grant, RLS, and trigger defense.
7. Permission overrides win over role defaults; `manage` implies the module's non-manage actions.
8. Demo rows are tagged with `is_demo` and `demo_key` and removal preserves records that real activity still references.

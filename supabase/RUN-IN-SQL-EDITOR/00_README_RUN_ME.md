# Run these repair migrations in Supabase SQL Editor

This folder contains only migrations added at or after `202612100021`.

1. Open a test Supabase project.
2. Open SQL Editor, create a New query, paste `01_...` through `13_...` one file at a time, and choose Run.
3. The expected result for each file is `Success. No rows returned`. Migrations are designed to be idempotent, but run a file only once unless retrying after a clear SQL error.
4. If a file reports an error, stop and copy the exact message. Do not continue to later files and do not assume partial execution is safe.
5. After every file succeeds, open `99_VERIFY.sql`, run it, and confirm the final row is `ALL_OK = true`.

Each file can be retried after the specific error is fixed. Rollback notes and object-specific recovery instructions are in each migration header. Do not use the SQL Editor on production until you have tested the order on a separate project.

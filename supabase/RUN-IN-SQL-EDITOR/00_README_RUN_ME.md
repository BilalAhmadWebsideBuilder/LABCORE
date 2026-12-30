# Run these repair migrations in Supabase SQL Editor

This is the repair batch only: it contains migrations `202612100021` through
`202612100033`. It does not contain the original schema migrations
`202611230001` through `202611300020`; those must already be applied to the
project. The matching canonical migration files are in `supabase/migrations/`.

1. Make a database backup and use a separate test Supabase project first.
2. In that project's Dashboard, open **SQL Editor** and choose **New query**.
3. Open each timestamped `.sql` file in this folder, copy its full contents,
   paste into a new SQL Editor query, and run the files in ascending numeric
   order: `202612100021` through `202612100033`. Run one file at a time.
4. Wait for a successful result before running the next file. If a file errors,
   stop, save the exact error, and do not continue until the cause is resolved.
5. After all 13 files succeed, run `99_VERIFY.sql`. Confirm every check is
   `true` and the final `ALL_OK` row is `true`.

Do not run the app's `load_demo_data` or `remove_demo_data` functions manually
from SQL Editor: they require an authenticated user and the app's permission
checks. Use the app's demo-data controls after signing in as an authorized
Lab Admin.

Do not mix this manual SQL Editor procedure with `supabase db push` for the
same migration history. SQL Editor execution does not register migrations in
Supabase CLI's migration history. After validating the complete sequence on a
test project, repeat it on the intended project only if this is the chosen
deployment method.

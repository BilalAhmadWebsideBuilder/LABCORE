# Known gaps

- Hosted Supabase, Supabase Auth, Edge Functions, and real credentials were not available in this keyless run.
- Authenticated browser and owner-account screenshots are not verified against a hosted project.
- The embedded PostgreSQL database validates migration SQL and plain-SQL assertions, but it does not prove hosted Supabase storage, Auth, SMTP, or Edge Function behavior.
- Receipt printing and browser print dialogs were validated only in the preview component, not against a real invoice.
- The local fixture preview proves layout and role/theme/viewports. Real API and RLS behavior still requires the owner checklist.
- The 40-invoice demo loader is implemented in UI/server code and tagged-data SQL, but full mixed-status invoice creation requires an applied database and service-role credentials.
- No migration or environment secret should be considered deployed until `99_VERIFY.sql` returns `ALL_OK = true`.

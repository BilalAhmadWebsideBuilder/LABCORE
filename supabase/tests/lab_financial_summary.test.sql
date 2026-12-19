begin;

create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select plan(7);

select set_config('labcore_test.run_id', gen_random_uuid()::text, true);
select set_config('labcore_test.staff_id', gen_random_uuid()::text, true);
select set_config('labcore_test.lab_id', gen_random_uuid()::text, true);
select set_config('labcore_test.patient_id', gen_random_uuid()::text, true);
select set_config('labcore_test.invoice_paid_id', gen_random_uuid()::text, true);
select set_config('labcore_test.invoice_due_id', gen_random_uuid()::text, true);
select set_config('labcore_test.invoice_void_id', gen_random_uuid()::text, true);

insert into auth.users (
  id, aud, role, email, email_confirmed_at, raw_app_meta_data,
  raw_user_meta_data, created_at, updated_at
)
values (
  current_setting('labcore_test.staff_id')::uuid,
  'authenticated',
  'authenticated',
  current_setting('labcore_test.run_id') || '@financial-summary.invalid',
  now(),
  '{"provider":"email","providers":["email"]}'::jsonb,
  '{"full_name":"Financial Summary Test"}'::jsonb,
  now(),
  now()
);

insert into public.labs(id, name, slug)
values (
  current_setting('labcore_test.lab_id')::uuid,
  'Financial Summary Test Lab',
  'financial-summary-' || left(replace(current_setting('labcore_test.run_id'), '-', ''), 20)
);

insert into public.memberships(lab_id, user_id, role, active)
values (
  current_setting('labcore_test.lab_id')::uuid,
  current_setting('labcore_test.staff_id')::uuid,
  'lab_admin',
  true
);

insert into public.lab_settings(lab_id, currency, timezone)
values (current_setting('labcore_test.lab_id')::uuid, 'PKR', 'UTC');

insert into public.page_grants(lab_id, user_id, page_key)
select current_setting('labcore_test.lab_id')::uuid,
  current_setting('labcore_test.staff_id')::uuid,
  page_key
from (values ('invoice_history'), ('test_billing')) pages(page_key);

insert into public.roles_permissions(lab_id, role_key, permission_key, allowed)
values (
  current_setting('labcore_test.lab_id')::uuid,
  'lab_admin',
  'billing.read',
  true
)
on conflict (lab_id, role_key, permission_key)
do update set allowed = excluded.allowed;

insert into public.patients(id, lab_id, patient_code, full_name, phone)
values (
  current_setting('labcore_test.patient_id')::uuid,
  current_setting('labcore_test.lab_id')::uuid,
  'FS-' || left(replace(current_setting('labcore_test.run_id'), '-', ''), 12),
  'Financial Summary Patient',
  '+15550001999'
);

insert into public.invoices(
  id, lab_id, patient_id, invoice_number, currency, subtotal, total, status, created_at
)
values
  (
    current_setting('labcore_test.invoice_paid_id')::uuid,
    current_setting('labcore_test.lab_id')::uuid,
    current_setting('labcore_test.patient_id')::uuid,
    'FS-PAID-' || left(replace(current_setting('labcore_test.run_id'), '-', ''), 12),
    'PKR', 100, 100, 'partially_paid', now()
  ),
  (
    current_setting('labcore_test.invoice_due_id')::uuid,
    current_setting('labcore_test.lab_id')::uuid,
    current_setting('labcore_test.patient_id')::uuid,
    'FS-DUE-' || left(replace(current_setting('labcore_test.run_id'), '-', ''), 12),
    'PKR', 50, 50, 'open', now()
  ),
  (
    current_setting('labcore_test.invoice_void_id')::uuid,
    current_setting('labcore_test.lab_id')::uuid,
    current_setting('labcore_test.patient_id')::uuid,
    'FS-VOID-' || left(replace(current_setting('labcore_test.run_id'), '-', ''), 12),
    'PKR', 25, 25, 'void', now()
  );

insert into public.invoice_items(
  lab_id, invoice_id, description, quantity, unit_price, line_total, department
)
values
  (current_setting('labcore_test.lab_id')::uuid, current_setting('labcore_test.invoice_paid_id')::uuid,
    'Hematology panel', 1, 60, 60, 'Hematology'),
  (current_setting('labcore_test.lab_id')::uuid, current_setting('labcore_test.invoice_paid_id')::uuid,
    'Chemistry panel', 1, 40, 40, 'Biochemistry');

insert into public.payments(lab_id, invoice_id, amount, method, received_at)
values
  (
    current_setting('labcore_test.lab_id')::uuid,
    current_setting('labcore_test.invoice_paid_id')::uuid,
    40,
    'cash',
    now() - interval '1 day'
  ),
  (
    current_setting('labcore_test.lab_id')::uuid,
    current_setting('labcore_test.invoice_paid_id')::uuid,
    20,
    'cash',
    now()
  );

set local role authenticated;
select set_config(
  'request.jwt.claim.sub',
  current_setting('labcore_test.staff_id'),
  true
);
select set_config(
  'request.jwt.claims',
  jsonb_build_object(
    'sub', current_setting('labcore_test.staff_id'),
    'role', 'authenticated'
  )::text,
  true
);
select set_config(
  'labcore_test.summary',
  public.lab_financial_summary(
    current_setting('labcore_test.lab_id')::uuid,
    (now() at time zone 'UTC')::date - 1,
    (now() at time zone 'UTC')::date
  )::text,
  true
);

select is(
  (current_setting('labcore_test.summary')::jsonb ->> 'revenue')::numeric,
  60::numeric,
  'Revenue is collected payments received within the selected range'
);
select is(
  (current_setting('labcore_test.summary')::jsonb ->> 'revenue_today')::numeric,
  60::numeric,
  'Today revenue is independent of the selected reporting range'
);
select is(
  (current_setting('labcore_test.summary')::jsonb ->> 'outstanding')::numeric,
  90::numeric,
  'Outstanding includes unpaid balances and excludes void invoices'
);
select is(
  (current_setting('labcore_test.summary')::jsonb ->> 'invoices_today')::integer,
  2,
  'Invoice count today excludes void invoices'
);
select is(
  (current_setting('labcore_test.summary')::jsonb ->> 'invoices_total')::integer,
  2,
  'Total invoice count excludes void invoices'
);
select is(
  (
    select (department.value ->> 'revenue')::numeric
    from jsonb_array_elements(current_setting('labcore_test.summary')::jsonb -> 'revenue_by_department') department(value)
    where department.value ->> 'department' = 'Hematology'
  ),
  36::numeric,
  'Department revenue allocates paid amounts proportionally from invoice items'
);
select is(
  (
    select (collection.value ->> 'amount')::numeric
    from jsonb_array_elements(current_setting('labcore_test.summary')::jsonb -> 'collections_by_day') collection(value)
    where collection.value ->> 'date' = (now() at time zone 'UTC')::date::text
  ),
  20::numeric,
  'Daily collections use payment dates in the configured laboratory timezone'
);

select * from finish();
rollback;

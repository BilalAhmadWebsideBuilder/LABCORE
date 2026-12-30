begin;

create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select plan(2);

select set_config('labcore_test.run_id', gen_random_uuid()::text, true);
select set_config('labcore_test.staff_id', gen_random_uuid()::text, true);
select set_config('labcore_test.lab_id', gen_random_uuid()::text, true);

insert into auth.users (
  id, aud, role, email, email_confirmed_at, raw_app_meta_data,
  raw_user_meta_data, created_at, updated_at
)
values (
  current_setting('labcore_test.staff_id')::uuid,
  'authenticated',
  'authenticated',
  current_setting('labcore_test.run_id') || '@identity-guard.invalid',
  now(),
  '{"provider":"email","providers":["email"]}'::jsonb,
  '{"full_name":"Identity Guard Test"}'::jsonb,
  now(),
  now()
);

insert into public.labs(id, name, slug)
values (
  current_setting('labcore_test.lab_id')::uuid,
  'Identity Guard Test Lab',
  'identity-guard-' || left(replace(current_setting('labcore_test.run_id'), '-', ''), 20)
);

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

set local role authenticated;
select throws_ok(
  format(
    'update public.labs set name = %L where id = %L::uuid',
    'Changed by tenant member',
    current_setting('labcore_test.lab_id')
  ),
  '42501',
  null,
  'RLS rejects direct lab identity updates by tenant members'
);

reset role;
set local role service_role;
select throws_ok(
  format(
    'update public.labs set name = %L where id = %L::uuid',
    'Changed by service role',
    current_setting('labcore_test.lab_id')
  ),
  '42501',
  'Laboratory identity can only be changed by a platform developer',
  'The identity trigger blocks non-developer updates even when RLS is bypassed'
);

select * from finish();
rollback;

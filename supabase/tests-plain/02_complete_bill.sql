insert into auth.users(id, email, email_confirmed_at)
values ('30000000-0000-4000-8000-000000000001', 'billing-test@labcore.test', now())
on conflict (id) do update set email=excluded.email;

insert into public.profiles(id, full_name)
values ('30000000-0000-4000-8000-000000000001', 'Billing Test Admin')
on conflict (id) do update set full_name=excluded.full_name;

insert into public.memberships(lab_id, user_id, role, active)
values (
  '10000000-0000-4000-8000-000000000001',
  '30000000-0000-4000-8000-000000000001',
  'lab_admin',
  true
) on conflict (lab_id, user_id) do update set role='lab_admin', active=true;

insert into public.page_grants(lab_id, user_id, page_key)
select '10000000-0000-4000-8000-000000000001',
       '30000000-0000-4000-8000-000000000001',
       page_key
from (values
  ('dashboard'),('test_billing'),('patients'),('samples'),('reports'),
  ('invoice_history'),('reagent_stock'),('settings'),('manage_users')
) pages(page_key)
on conflict do nothing;

set local role authenticated;
select set_config('request.jwt.claim.sub', '30000000-0000-4000-8000-000000000001', true);
select set_config('request.jwt.claim.role', 'authenticated', true);

do $$ begin
  if not public.has_lab_permission(
    '10000000-0000-4000-8000-000000000001',
    'billing.discount'
  ) then
    raise exception 'FAIL: lab admin should have billing.discount';
  end if;
  raise notice 'PASS: lab admin discount permission is inherited';
end $$;

select public.complete_bill(
  '10000000-0000-4000-8000-000000000001',
  '10000000-0000-4000-8000-000000000501',
  null,
  null,
  '[{"service_id":"10000000-0000-4000-8000-000000000101","quantity":2},{"service_id":"10000000-0000-4000-8000-000000000102","quantity":1}]'::jsonb,
  300,
  'Two-test demonstration',
  1000,
  'cash'
);

reset role;

do $$ declare
  inv record;
begin
  select * into inv
  from public.invoices
  where lab_id='10000000-0000-4000-8000-000000000001'
  order by created_at desc
  limit 1;
  if inv is null then
    raise exception 'FAIL: complete_bill did not create an invoice';
  end if;
  if inv.total <> 4600 then
    raise exception 'FAIL: complete_bill total was %, expected 4600', inv.total;
  end if;
  if inv.status <> 'partially_paid' then
    raise exception 'FAIL: complete_bill status was %, expected partially_paid', inv.status;
  end if;
  if (select count(*)
      from public.samples s
      join public.order_items oi on oi.id=s.order_item_id
      where oi.visit_id=inv.visit_id) <> 3 then
    raise exception 'FAIL: complete_bill did not create quantity-correct samples';
  end if;
  raise notice 'PASS: complete_bill creates partial invoice and quantity-correct samples';
end $$;

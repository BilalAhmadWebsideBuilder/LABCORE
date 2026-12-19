-- Migration 202611300018: Secure Estimated Profit RPC
create or replace function public.get_lab_estimated_profit(target_lab uuid)
returns numeric(12,2)
language plpgsql
security definer
set search_path = ''
as $$
declare
  total_revenue numeric(12,2) := 0;
  total_expenses numeric(12,2) := 0;
  lab_role text;
begin
  if auth.uid() is null then
    raise exception using errcode = '42501', message = 'Authentication required';
  end if;

  select m.role into lab_role
  from public.memberships m
  where m.lab_id = target_lab
    and m.user_id = auth.uid()
    and m.active = true;

  if lab_role is null or lab_role not in ('lab_admin', 'billing_staff') then
    raise exception using errcode = '42501', message = 'Permission denied for financial analytics';
  end if;

  select coalesce(sum(i.total), 0)
  into total_revenue
  from public.invoices i
  where i.lab_id = target_lab;

  select coalesce(sum(e.amount), 0)
  into total_expenses
  from public.expenses e
  where e.lab_id = target_lab
    and e.deleted_at is null;

  return total_revenue - total_expenses;
end;
$$;

revoke all on function public.get_lab_estimated_profit(uuid) from public, anon;
grant execute on function public.get_lab_estimated_profit(uuid) to authenticated;

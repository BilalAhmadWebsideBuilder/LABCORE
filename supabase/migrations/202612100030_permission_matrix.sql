create table if not exists public.user_permissions (
  lab_id uuid not null references public.labs(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  permission_key text not null,
  allowed boolean not null,
  granted_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  primary key (lab_id, user_id, permission_key)
);

alter table public.user_permissions enable row level security;
revoke all on public.user_permissions from public, anon, authenticated;

create or replace function public.has_permission(p_lab uuid, p_key text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((
    select override.allowed
    from public.user_permissions override
    where override.lab_id = p_lab
      and override.user_id = (select auth.uid())
      and override.permission_key = p_key
  ), (
    select role_permission.allowed
    from public.memberships membership
    join public.roles_permissions role_permission
      on role_permission.lab_id = membership.lab_id
     and role_permission.role_key = membership.role
     and role_permission.permission_key = p_key
    where membership.lab_id = p_lab
      and membership.user_id = (select auth.uid())
      and membership.active
  ), (
    select role_default.allowed
    from public.memberships membership
    join public.role_default_permissions role_default
      on role_default.role_key = membership.role
     and role_default.permission_key = p_key
    where membership.lab_id = p_lab
      and membership.user_id = (select auth.uid())
      and membership.active
  ), false)
  or exists (
    select 1
    from public.memberships membership
    where membership.lab_id = p_lab
      and membership.user_id = (select auth.uid())
      and membership.active
      and p_key <> split_part(p_key, '.', 1) || '.manage'
      and coalesce((
        select override.allowed
        from public.user_permissions override
        where override.lab_id = p_lab
          and override.user_id = membership.user_id
          and override.permission_key = split_part(p_key, '.', 1) || '.manage'
      ), (
        select role_permission.allowed
        from public.roles_permissions role_permission
        where role_permission.lab_id = membership.lab_id
          and role_permission.role_key = membership.role
          and role_permission.permission_key = split_part(p_key, '.', 1) || '.manage'
      ), (
        select role_default.allowed
        from public.role_default_permissions role_default
        where role_default.role_key = membership.role
          and role_default.permission_key = split_part(p_key, '.', 1) || '.manage'
      ), false)
  );
$$;

revoke all on function public.has_permission(uuid, text) from public, anon;
grant execute on function public.has_permission(uuid, text) to authenticated;

create or replace function public.set_staff_permission_overrides(
  p_lab_id uuid,
  p_user_id uuid,
  p_permission_keys text[]
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  permission_key text;
begin
  if auth.uid() is null or not public.has_permission(p_lab_id, 'users.manage') then
    raise exception using errcode = '42501', message = 'User permission management required';
  end if;
  if not exists (
    select 1
    from public.memberships membership
    where membership.lab_id = p_lab_id
      and membership.user_id = p_user_id
  ) then
    raise exception using errcode = 'P0002', message = 'Staff membership not found';
  end if;
  if exists (
    select 1
    from unnest(coalesce(p_permission_keys, '{}'::text[])) permission_key
    where permission_key not in (
      'patients.view','patients.add','patients.edit','patients.delete','patients.manage',
      'tests.view','tests.add','tests.edit','tests.delete','tests.manage',
      'prices.view','prices.add','prices.edit','prices.delete','prices.manage',
      'departments.view','departments.add','departments.edit','departments.delete','departments.manage',
      'doctors.view','doctors.add','doctors.edit','doctors.delete','doctors.manage',
      'billing.view','billing.add','billing.edit','billing.delete','billing.manage','billing.discount',
      'invoices.view','invoices.add','invoices.edit','invoices.delete','invoices.manage',
      'samples.view','samples.add','samples.edit','samples.delete','samples.manage',
      'reports.view','reports.add','reports.edit','reports.delete','reports.manage','reports.verify','reports.publish',
      'reagents.view','reagents.add','reagents.edit','reagents.delete','reagents.manage',
      'expenses.view','expenses.add','expenses.edit','expenses.delete','expenses.manage',
      'analytics.view','analytics.add','analytics.edit','analytics.delete','analytics.manage',
      'users.view','users.add','users.edit','users.delete','users.manage',
      'settings.view','settings.add','settings.edit','settings.delete','settings.manage',
      'receipts.view','receipts.add','receipts.edit','receipts.delete','receipts.manage',
      'demo.view','demo.add','demo.edit','demo.delete','demo.manage'
    )
  ) then
    raise exception using errcode = '22023', message = 'One or more permission keys are invalid';
  end if;
  if exists (
    select 1
    from unnest(coalesce(p_permission_keys, '{}'::text[])) permission_key
    where not public.has_permission(p_lab_id, permission_key)
  ) then
    raise exception using errcode = '42501', message = 'You can only grant permissions you hold';
  end if;

  delete from public.user_permissions
  where lab_id = p_lab_id and user_id = p_user_id;

  insert into public.user_permissions(lab_id, user_id, permission_key, allowed, granted_by)
  select p_lab_id, p_user_id, permission_key, true, auth.uid()
  from unnest(coalesce(p_permission_keys, '{}'::text[])) permission_key;

  update public.user_permissions
  set allowed = false
  where lab_id = p_lab_id
    and user_id = p_user_id
    and permission_key = '__unset__';
end;
$$;

revoke all on function public.set_staff_permission_overrides(uuid, uuid, text[]) from public, anon;
grant execute on function public.set_staff_permission_overrides(uuid, uuid, text[]) to authenticated;

drop function public.get_lab_staff_access(uuid);

create function public.get_lab_staff_access(p_lab_id uuid)
returns table(
  user_id uuid,
  full_name text,
  phone text,
  email text,
  email_confirmed boolean,
  role text,
  active boolean,
  page_keys text[],
  permission_keys text[]
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null or not public.has_permission(p_lab_id, 'users.view') then
    raise exception using errcode = '42501', message = 'Staff management permission required';
  end if;

  return query
    select
      membership.user_id,
      coalesce(profile.full_name, ''),
      profile.phone,
      user_account.email,
      user_account.email_confirmed_at is not null,
      membership.role,
      membership.active,
      coalesce(array_agg(distinct page_grant.page_key order by page_grant.page_key)
        filter (where page_grant.page_key is not null), '{}'::text[]),
      coalesce(array_agg(distinct user_permission.permission_key order by user_permission.permission_key)
        filter (where user_permission.permission_key is not null), '{}'::text[])
    from public.memberships membership
    left join public.profiles profile on profile.id = membership.user_id
    left join auth.users user_account on user_account.id = membership.user_id
    left join public.page_grants page_grant
      on page_grant.lab_id = membership.lab_id and page_grant.user_id = membership.user_id
    left join public.user_permissions user_permission
      on user_permission.lab_id = membership.lab_id
     and user_permission.user_id = membership.user_id
     and user_permission.allowed
    where membership.lab_id = p_lab_id
    group by
      membership.user_id, profile.full_name, profile.phone,
      user_account.email, user_account.email_confirmed_at,
      membership.role, membership.active
    order by membership.role, profile.full_name nulls last;
end;
$$;

revoke all on function public.get_lab_staff_access(uuid) from public, anon;
grant execute on function public.get_lab_staff_access(uuid) to authenticated;

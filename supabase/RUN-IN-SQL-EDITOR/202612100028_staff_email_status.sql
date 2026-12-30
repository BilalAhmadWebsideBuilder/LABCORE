-- LabCore owner migration: idempotent repair object(s) for this repair batch.
-- Rollback: restore a database backup or remove only the objects added by this file after all dependent repair files are reversed.
-- Run only once on a test project, then once on the intended project when verified.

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
  page_keys text[]
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null or not public.has_lab_permission(p_lab_id, 'staff.manage') then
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
      coalesce(array_agg(page_grant.page_key order by page_grant.page_key)
        filter (where page_grant.page_key is not null), '{}'::text[])
    from public.memberships membership
    left join public.profiles profile on profile.id = membership.user_id
    left join auth.users user_account on user_account.id = membership.user_id
    left join public.page_grants page_grant
      on page_grant.lab_id = membership.lab_id and page_grant.user_id = membership.user_id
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

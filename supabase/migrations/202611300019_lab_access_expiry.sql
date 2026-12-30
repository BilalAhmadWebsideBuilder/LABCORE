-- Add lab access expiry and freeze controls for platform developers
alter table public.labs
  add column if not exists access_expires_at timestamptz null;

-- Update is_lab_member so expired or suspended labs automatically freeze access
-- while preserving all lab data intact.
create or replace function public.is_lab_member(target_lab uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select not public.is_platform_developer()
    and exists (
      select 1
      from public.memberships m
      join public.labs l on l.id = m.lab_id
      where m.lab_id = target_lab
        and m.user_id = (select auth.uid())
        and m.active
        and l.status = 'active'
        and (l.access_expires_at is null or l.access_expires_at > now())
    );
$$;

create or replace function public.set_lab_access_duration(
  p_lab_id uuid,
  p_expires_at timestamptz default null,
  p_status text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null or not public.is_platform_developer() then
    raise exception using errcode = '42501', message = 'Platform developer access required';
  end if;

  if p_status is not null and p_status not in ('active', 'suspended') then
    raise exception using errcode = '22023', message = 'Status must be active or suspended';
  end if;

  update public.labs
  set
    access_expires_at = p_expires_at,
    status = coalesce(p_status, status),
    updated_at = now()
  where id = p_lab_id;

  if not found then
    raise exception using errcode = 'P0002', message = 'Laboratory not found';
  end if;
end;
$$;

revoke all on function public.set_lab_access_duration(uuid, timestamptz, text) from public, anon;
grant execute on function public.set_lab_access_duration(uuid, timestamptz, text) to authenticated;

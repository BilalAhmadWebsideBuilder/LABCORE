-- Allow Platform Developer to edit lab details, logo, admin profile, and page grants;
-- Allow Lab Admin to save lab logo for printed receipts.

create or replace function public.set_lab_logo_by_admin(
  p_lab_id uuid,
  p_logo_path text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception using errcode = '42501', message = 'Authentication required';
  end if;

  if not public.is_platform_developer() then
    if not exists (
      select 1
      from public.memberships m
      where m.lab_id = p_lab_id
        and m.user_id = (select auth.uid())
        and m.active
        and m.role = 'lab_admin'
    ) or not public.has_lab_permission(p_lab_id, 'settings.manage') then
      raise exception using errcode = '42501', message = 'Only a laboratory admin or superadmin can change the lab logo';
    end if;
  end if;

  update public.labs
  set logo_path = p_logo_path, updated_at = now()
  where id = p_lab_id;
end;
$$;

revoke all on function public.set_lab_logo_by_admin(uuid, text) from public, anon;
grant execute on function public.set_lab_logo_by_admin(uuid, text) to authenticated;

create or replace function public.update_lab_and_admin(
  p_lab_id uuid,
  p_name text,
  p_currency text,
  p_timezone text,
  p_logo_path text default null,
  p_admin_user_id uuid default null,
  p_admin_name text default null,
  p_page_keys text[] default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_page text;
begin
  if auth.uid() is null or not public.is_platform_developer() then
    raise exception using errcode = '42501', message = 'Platform developer access required';
  end if;

  if p_name is null or length(btrim(p_name)) not between 2 and 120 then
    raise exception using errcode = '22023', message = 'Lab name must be between 2 and 120 characters';
  end if;

  if p_currency is null or p_currency !~ '^[A-Z]{3}$' then
    raise exception using errcode = '22023', message = 'Currency must be a 3-letter uppercase code';
  end if;

  update public.labs
  set
    name = btrim(p_name),
    currency = p_currency,
    timezone = coalesce(nullif(btrim(p_timezone), ''), timezone),
    logo_path = coalesce(p_logo_path, logo_path),
    updated_at = now()
  where id = p_lab_id;

  if not found then
    raise exception using errcode = 'P0002', message = 'Laboratory not found';
  end if;

  update public.lab_settings
  set
    name = btrim(p_name),
    currency = p_currency,
    timezone = coalesce(nullif(btrim(p_timezone), ''), timezone),
    updated_at = now()
  where lab_id = p_lab_id;

  if p_admin_user_id is not null and p_admin_name is not null and length(btrim(p_admin_name)) >= 2 then
    update public.profiles
    set full_name = btrim(p_admin_name), updated_at = now()
    where id = p_admin_user_id;
  end if;

  if p_admin_user_id is not null and p_page_keys is not null then
    delete from public.page_grants
    where lab_id = p_lab_id and user_id = p_admin_user_id;

    foreach v_page in array p_page_keys loop
      insert into public.page_grants (lab_id, user_id, page_key, granted_by)
      values (p_lab_id, p_admin_user_id, v_page, auth.uid())
      on conflict (lab_id, user_id, page_key) do nothing;
    end loop;
  end if;
end;
$$;

revoke all on function public.update_lab_and_admin(uuid, text, text, text, text, uuid, text, text[]) from public, anon;
grant execute on function public.update_lab_and_admin(uuid, text, text, text, text, uuid, text, text[]) to authenticated;

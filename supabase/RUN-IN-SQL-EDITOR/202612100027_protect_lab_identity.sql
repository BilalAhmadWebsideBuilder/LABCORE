-- LabCore owner migration: idempotent repair object(s) for this repair batch.
-- Rollback: restore a database backup or remove only the objects added by this file after all dependent repair files are reversed.
-- Run only once on a test project, then once on the intended project when verified.

create or replace function public.guard_lab_identity()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_platform_developer() and (
    new.name is distinct from old.name
    or new.logo_path is distinct from old.logo_path
    or new.address is distinct from old.address
    or new.city is distinct from old.city
    or new.phone is distinct from old.phone
    or new.email is distinct from old.email
  ) then
    raise exception using errcode = '42501', message = 'Laboratory identity can only be changed by a platform developer';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_guard_lab_identity on public.labs;
create trigger trg_guard_lab_identity
before update on public.labs
for each row execute function public.guard_lab_identity();

drop policy if exists labs_update_dev_only on public.labs;
create policy labs_update_dev_only on public.labs
for update to authenticated
using (public.is_platform_developer())
with check (public.is_platform_developer());

revoke update on public.labs from authenticated;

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
  if auth.uid() is null or not public.is_platform_developer() then
    raise exception using errcode = '42501', message = 'Only platform developers may change a laboratory logo';
  end if;

  update public.labs
  set logo_path = p_logo_path, updated_at = now()
  where id = p_lab_id;
  if not found then
    raise exception using errcode = 'P0002', message = 'Laboratory not found';
  end if;
end;
$$;

revoke all on function public.set_lab_logo_by_admin(uuid, text) from public, anon;
grant execute on function public.set_lab_logo_by_admin(uuid, text) to authenticated;

-- LabCore owner migration: idempotent repair object(s) for this repair batch.
-- Rollback: restore a database backup or remove only the objects added by this file after all dependent repair files are reversed.
-- Run only once on a test project, then once on the intended project when verified.

create table if not exists public.lab_receipt_settings (
  lab_id uuid primary key references public.labs(id) on delete cascade,
  template_id text not null default 'thermal'
    check (template_id in ('thermal', 'invoice', 'fullpage')),
  allowed_formats text[] not null default array['thermal80']::text[],
  terms text[] not null default '{}'::text[],
  instructions text,
  thank_you text not null default 'Thank you for choosing our laboratory.',
  signatory_name text,
  signatory_title text,
  updated_at timestamptz not null default now(),
  constraint lab_receipt_settings_formats_check
    check (
      cardinality(allowed_formats) between 1 and 3
      and allowed_formats <@ array['thermal80', 'a5', 'a4']::text[]
    ),
  constraint lab_receipt_settings_terms_check
    check (cardinality(terms) <= 10)
);

alter table public.lab_receipt_settings enable row level security;
revoke all on public.lab_receipt_settings from public, anon, authenticated;

create or replace function public.get_lab_receipt_settings(p_lab_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  settings public.lab_receipt_settings;
begin
  if auth.uid() is null or not public.has_lab_permission(p_lab_id, 'settings.read') then
    raise exception using errcode = '42501', message = 'Receipt settings access required';
  end if;

  insert into public.lab_receipt_settings(lab_id)
  values (p_lab_id)
  on conflict (lab_id) do nothing;

  select * into settings
  from public.lab_receipt_settings
  where lab_id = p_lab_id;

  return jsonb_build_object(
    'template_id', settings.template_id,
    'allowed_formats', settings.allowed_formats,
    'terms', settings.terms,
    'instructions', settings.instructions,
    'thank_you', settings.thank_you,
    'signatory_name', settings.signatory_name,
    'signatory_title', settings.signatory_title
  );
end;
$$;

create or replace function public.save_lab_receipt_settings(
  p_lab_id uuid,
  p_template_id text,
  p_allowed_formats text[],
  p_terms text[],
  p_instructions text,
  p_thank_you text,
  p_signatory_name text,
  p_signatory_title text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null or not public.has_lab_permission(p_lab_id, 'settings.manage') then
    raise exception using errcode = '42501', message = 'Receipt settings management permission required';
  end if;
  if p_template_id not in ('thermal', 'invoice', 'fullpage')
    or p_allowed_formats is null
    or cardinality(p_allowed_formats) not between 1 and 3
    or not (p_allowed_formats <@ array['thermal80', 'a5', 'a4']::text[])
    or cardinality(p_terms) > 10
    or exists (
      select 1 from unnest(coalesce(p_terms, '{}'::text[])) term
      where length(btrim(term)) not between 1 and 240
    )
    or length(coalesce(p_instructions, '')) > 1000
    or length(coalesce(p_thank_you, '')) not between 1 and 240
    or length(coalesce(p_signatory_name, '')) > 120
    or length(coalesce(p_signatory_title, '')) > 120 then
    raise exception using errcode = '22023', message = 'Receipt settings are invalid';
  end if;

  insert into public.lab_receipt_settings(
    lab_id, template_id, allowed_formats, terms, instructions,
    thank_you, signatory_name, signatory_title, updated_at
  )
  values (
    p_lab_id, p_template_id, p_allowed_formats, coalesce(p_terms, '{}'::text[]),
    nullif(btrim(p_instructions), ''), btrim(p_thank_you),
    nullif(btrim(p_signatory_name), ''), nullif(btrim(p_signatory_title), ''), now()
  )
  on conflict (lab_id) do update set
    template_id = excluded.template_id,
    allowed_formats = excluded.allowed_formats,
    terms = excluded.terms,
    instructions = excluded.instructions,
    thank_you = excluded.thank_you,
    signatory_name = excluded.signatory_name,
    signatory_title = excluded.signatory_title,
    updated_at = now();
end;
$$;

create or replace function public.save_lab_settings(
  p_lab_id uuid,
  p_name text,
  p_city text,
  p_phone text,
  p_email text,
  p_address text,
  p_currency text,
  p_timezone text,
  p_receipt_format text,
  p_receipt_footer text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null or not public.is_platform_developer() then
    raise exception using errcode = '42501', message = 'Only platform developers may change protected laboratory identity';
  end if;
  if p_name is null or length(btrim(p_name)) not between 2 and 120
    or p_currency !~ '^[A-Z]{3}$'
    or p_timezone is null or length(p_timezone) > 80
    or p_receipt_format not in ('thermal_80mm','a4_lab_memo')
    or length(coalesce(p_receipt_footer, '')) > 500 then
    raise exception using errcode = '22023', message = 'One or more laboratory settings are invalid';
  end if;

  update public.labs
  set name = btrim(p_name),
      city = nullif(btrim(p_city), ''),
      phone = nullif(btrim(p_phone), ''),
      email = nullif(btrim(p_email), ''),
      address = nullif(btrim(p_address), ''),
      receipt_format = p_receipt_format,
      receipt_footer = nullif(btrim(p_receipt_footer), ''),
      updated_at = now()
  where id = p_lab_id;
  update public.lab_settings
  set currency = p_currency::char(3), timezone = btrim(p_timezone), updated_at = now()
  where lab_id = p_lab_id;
  if not found then
    raise exception using errcode = 'P0002', message = 'Laboratory settings not found';
  end if;
end;
$$;

drop function public.update_lab_and_admin(uuid,text,text,text,text,uuid,text,text[]);

create function public.update_lab_and_admin(
  p_lab_id uuid,
  p_name text,
  p_currency text,
  p_timezone text,
  p_logo_path text default null,
  p_admin_user_id uuid default null,
  p_admin_name text default null,
  p_page_keys text[] default null,
  p_city text default null,
  p_phone text default null,
  p_email text default null,
  p_address text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  page text;
begin
  if auth.uid() is null or not public.is_platform_developer() then
    raise exception using errcode = '42501', message = 'Platform developer access required';
  end if;
  if p_name is null or length(btrim(p_name)) not between 2 and 120
    or p_currency is null or p_currency !~ '^[A-Z]{3}$'
    or length(coalesce(p_city, '')) > 80
    or length(coalesce(p_phone, '')) > 32
    or (nullif(btrim(p_email), '') is not null and btrim(p_email) !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$')
    or length(coalesce(p_address, '')) > 240 then
    raise exception using errcode = '22023', message = 'Protected laboratory identity is invalid';
  end if;

  update public.labs
  set name = btrim(p_name),
      city = nullif(btrim(p_city), ''),
      phone = nullif(btrim(p_phone), ''),
      email = nullif(btrim(p_email), ''),
      address = nullif(btrim(p_address), ''),
      logo_path = coalesce(p_logo_path, logo_path),
      updated_at = now()
  where id = p_lab_id;
  if not found then
    raise exception using errcode = 'P0002', message = 'Laboratory not found';
  end if;

  update public.lab_settings
  set currency = p_currency,
      timezone = coalesce(nullif(btrim(p_timezone), ''), timezone),
      updated_at = now()
  where lab_id = p_lab_id;

  if p_admin_user_id is not null and p_admin_name is not null and length(btrim(p_admin_name)) >= 2 then
    update public.profiles
    set full_name = btrim(p_admin_name), updated_at = now()
    where id = p_admin_user_id;
  end if;
  if p_admin_user_id is not null and p_page_keys is not null then
    delete from public.page_grants where lab_id = p_lab_id and user_id = p_admin_user_id;
    foreach page in array p_page_keys loop
      insert into public.page_grants(lab_id, user_id, page_key, granted_by)
      values (p_lab_id, p_admin_user_id, page, auth.uid())
      on conflict (lab_id, user_id, page_key) do nothing;
    end loop;
  end if;
end;
$$;

revoke all on function public.get_lab_receipt_settings(uuid) from public, anon;
revoke all on function public.save_lab_receipt_settings(uuid,text,text[],text[],text,text,text,text) from public, anon;
revoke all on function public.update_lab_and_admin(uuid,text,text,text,text,uuid,text,text[],text,text,text,text) from public, anon;
grant execute on function public.get_lab_receipt_settings(uuid) to authenticated;
grant execute on function public.save_lab_receipt_settings(uuid,text,text[],text[],text,text,text,text) to authenticated;
grant execute on function public.update_lab_and_admin(uuid,text,text,text,text,uuid,text,text[],text,text,text,text) to authenticated;

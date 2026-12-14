set role authenticated;
select set_config('request.jwt.claim.sub', '30000000-0000-4000-8000-000000000001', true);

do $$ begin
  if public.is_platform_developer() then
    raise exception 'FAIL: test tenant member is being treated as platform developer';
  end if;
  raise notice 'PASS: tenant member is not a platform developer';
end $$;

do $$ begin
  begin
    update public.labs
    set name='Unauthorized Identity Change'
    where id='10000000-0000-4000-8000-000000000001';
    raise exception 'FAIL: Lab Admin identity update unexpectedly succeeded';
  exception when insufficient_privilege then
    raise notice 'PASS: Lab Admin identity update is denied by RLS';
  when sqlstate '42501' then
    raise notice 'PASS: Lab Admin identity update is denied by identity trigger';
  end;
end $$;

reset role;
do $$ begin
  insert into public.user_permissions(lab_id, user_id, permission_key, allowed, granted_by)
  values (
    '10000000-0000-4000-8000-000000000001',
    '30000000-0000-4000-8000-000000000001',
    'prices.edit',
    true,
    '30000000-0000-4000-8000-000000000001'
  )
  on conflict (lab_id, user_id, permission_key) do update set allowed=true;
  raise notice 'PASS: per-user permission override is writable';
end $$;

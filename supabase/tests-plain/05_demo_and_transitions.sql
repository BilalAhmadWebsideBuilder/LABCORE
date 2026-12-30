do $$ begin
  if not exists (
    select 1
    from pg_proc
    where proname='load_demo_data'
      and pg_function_is_visible(oid)
  ) then
    raise exception 'FAIL: load_demo_data RPC is missing';
  end if;
  if not exists (
    select 1
    from pg_proc
    where proname='remove_demo_data'
      and pg_function_is_visible(oid)
  ) then
    raise exception 'FAIL: remove_demo_data RPC is missing';
  end if;
  raise notice 'PASS: demo load/remove RPCs exist';
end $$;

do $$ begin
  perform public.update_order_item_status(
    '10000000-0000-4000-8000-000000000001',
    '00000000-0000-4000-8000-000000000001',
    'cancelled'
  );
  raise exception 'FAIL: sample transition unexpectedly accepted a cancelled status';
exception
  when insufficient_privilege then
    raise notice 'PASS: invalid forward transition is denied';
  when data_exception then
    raise notice 'PASS: invalid forward transition is denied';
  when others then
    if sqlerrm like '%valid forward order status%' then
      raise notice 'PASS: invalid forward transition is denied';
    else
      raise;
    end if;
end $$;

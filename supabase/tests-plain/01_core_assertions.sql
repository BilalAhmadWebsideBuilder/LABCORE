do $$ begin
  if not exists (select 1 from pg_proc where pronamespace='public'::regnamespace and proname='complete_bill') then
    raise exception 'FAIL: complete_bill is missing';
  end if;
  if not exists (select 1 from pg_proc where pronamespace='public'::regnamespace and proname='lab_financial_summary') then
    raise exception 'FAIL: lab_financial_summary is missing';
  end if;
  if to_regclass('public.stock_alerts') is null then
    raise exception 'FAIL: stock_alerts is missing';
  end if;
  if to_regclass('public.user_permissions') is null then
    raise exception 'FAIL: user_permissions is missing';
  end if;
  raise notice 'PASS: required billing, financial, stock and permission objects exist';
end $$;

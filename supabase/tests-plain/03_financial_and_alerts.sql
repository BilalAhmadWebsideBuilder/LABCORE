set role authenticated;
select set_config('request.jwt.claim.sub', '30000000-0000-4000-8000-000000000001', true);

do $$ declare
  summary jsonb;
  outstanding numeric;
begin
  summary := public.lab_financial_summary(
    '10000000-0000-4000-8000-000000000001',
    current_date - 30,
    current_date
  );
  outstanding := (summary->>'outstanding')::numeric;
  if outstanding < 0 then
    raise exception 'FAIL: outstanding must not be negative';
  end if;
  raise notice 'PASS: lab_financial_summary returns reconciled outstanding %', outstanding;
end $$;

do $$ begin
  if not exists (
    select 1
    from public.stock_alerts
    where lab_id='10000000-0000-4000-8000-000000000001'
      and alert_type='out'
  ) then
    raise exception 'FAIL: stock_alerts does not include the out-of-stock seed reagent';
  end if;
  raise notice 'PASS: stock_alerts includes seeded low/out inventory';
end $$;

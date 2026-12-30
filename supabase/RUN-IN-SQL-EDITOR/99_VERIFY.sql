-- LabCore owner migration: idempotent repair object(s) for this repair batch.
-- Rollback: restore a database backup or remove only the objects added by this file after all dependent repair files are reversed.
-- Run only once on a test project, then once on the intended project when verified.

with checks(check_name, ok) as (
  select 'complete_bill_exists',
    exists(select 1 from pg_proc where pronamespace='public'::regnamespace and proname='complete_bill')
  union all
  select 'lab_financial_summary_exists',
    exists(select 1 from pg_proc where pronamespace='public'::regnamespace and proname='lab_financial_summary')
  union all
  select 'stock_alerts_exists',
    to_regclass('public.stock_alerts') is not null
  union all
  select 'user_permissions_exists',
    to_regclass('public.user_permissions') is not null
  union all
  select 'lab_receipt_settings_exists',
    to_regclass('public.lab_receipt_settings') is not null
  union all
  select 'identity_guard_trigger_exists',
    exists(select 1 from pg_trigger where tgname='trg_guard_lab_identity')
  union all
  select 'demo_load_exists',
    exists(select 1 from pg_proc where pronamespace='public'::regnamespace and proname='load_demo_data')
  union all
  select 'demo_remove_exists',
    exists(select 1 from pg_proc where pronamespace='public'::regnamespace and proname='remove_demo_data')
  union all
  select 'complete_bill_authenticated_execute',
    case
      when to_regprocedure('public.complete_bill(uuid,uuid,jsonb,uuid,jsonb,numeric,text,numeric,text)') is not null
      then has_function_privilege(
        'authenticated',
        to_regprocedure('public.complete_bill(uuid,uuid,jsonb,uuid,jsonb,numeric,text,numeric,text)'),
        'EXECUTE'
      )
      else false
    end
  union all
  select 'complete_bill_anon_denied',
    case
      when to_regprocedure('public.complete_bill(uuid,uuid,jsonb,uuid,jsonb,numeric,text,numeric,text)') is not null
      then not has_function_privilege(
        'anon',
        to_regprocedure('public.complete_bill(uuid,uuid,jsonb,uuid,jsonb,numeric,text,numeric,text)'),
        'EXECUTE'
      )
      else false
    end
  union all
  select 'financial_summary_authenticated_execute',
    case
      when to_regprocedure('public.lab_financial_summary(uuid,date,date)') is not null
      then has_function_privilege(
        'authenticated',
        to_regprocedure('public.lab_financial_summary(uuid,date,date)'),
        'EXECUTE'
      )
      else false
    end
  union all
  select 'financial_summary_anon_denied',
    case
      when to_regprocedure('public.lab_financial_summary(uuid,date,date)') is not null
      then not has_function_privilege(
        'anon',
        to_regprocedure('public.lab_financial_summary(uuid,date,date)'),
        'EXECUTE'
      )
      else false
    end
  union all
  select 'patient_rls_enabled',
    coalesce((select relrowsecurity from pg_class where oid='public.patients'::regclass), false)
  union all
  select 'invoice_rls_enabled',
    coalesce((select relrowsecurity from pg_class where oid='public.invoices'::regclass), false)
  union all
  select 'samples_rls_enabled',
    coalesce((select relrowsecurity from pg_class where oid='public.samples'::regclass), false)
  union all
  select 'reports_rls_enabled',
    coalesce((select relrowsecurity from pg_class where oid='public.report_results'::regclass), false)
  union all
  select 'reagent_rls_enabled',
    coalesce((select relrowsecurity from pg_class where oid='public.reagent_stock'::regclass), false)
  union all
  select 'permission_catalog_backfilled',
    exists(select 1 from public.permission_catalog where permission_key='billing.discount')
    and exists(select 1 from public.permission_catalog where permission_key='prices.edit')
    and exists(select 1 from public.permission_catalog where permission_key='reports.publish')
)
select check_name, ok from checks
union all
select 'ALL_OK', bool_and(ok)
from checks
order by check_name;

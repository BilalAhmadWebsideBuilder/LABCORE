-- LabCore owner migration: idempotent repair object(s) for this repair batch.
-- Rollback: restore a database backup or remove only the objects added by this file after all dependent repair files are reversed.
-- Run only once on a test project, then once on the intended project when verified.

create or replace view public.stock_alerts
with (security_invoker=true)
as
select
  reagent.lab_id,
  reagent.id,
  reagent.name,
  reagent.quantity,
  reagent.reorder_level,
  reagent.expiry_date,
  case
    when reagent.quantity = 0 then 'out'
    when reagent.quantity <= reagent.reorder_level then 'low'
    when reagent.expiry_date is not null and reagent.expiry_date <= current_date + 14 then 'expiring'
    else null
  end as alert_type
from public.reagent_stock reagent
where reagent.deleted_at is null
  and (
    reagent.quantity = 0
    or reagent.quantity <= reagent.reorder_level
    or (reagent.expiry_date is not null and reagent.expiry_date <= current_date + 45)
  );

revoke all on table public.stock_alerts from public, anon;
grant select on table public.stock_alerts to authenticated;

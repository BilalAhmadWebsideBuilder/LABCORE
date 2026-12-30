-- LabCore owner migration: idempotent repair object(s) for this repair batch.
-- Rollback: restore a database backup or remove only the objects added by this file after all dependent repair files are reversed.
-- Run only once on a test project, then once on the intended project when verified.

drop function if exists public.complete_bill(uuid, uuid, jsonb, uuid, jsonb, numeric, text, numeric, text);

create or replace function public.complete_bill(
  p_lab_id uuid,
  p_patient_id uuid,
  p_new_patient jsonb,
  p_referring_doctor_id uuid,
  p_items jsonb,
  p_discount numeric,
  p_discount_reason text,
  p_initial_payment numeric,
  p_payment_method text
)
returns table(
  invoice_id uuid,
  invoice_number text,
  patient_id uuid,
  patient_code text,
  visit_code text,
  receipt jsonb
)
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception using errcode = '42501', message = 'Authentication required';
  end if;

  return query
  select
    result.invoice_id,
    result.invoice_number,
    result.patient_id,
    result.patient_code,
    result.visit_code,
    result.receipt
  from public.complete_lab_invoice(
    p_lab_id,
    p_patient_id,
    p_new_patient,
    p_referring_doctor_id,
    p_items,
    p_discount,
    p_discount_reason,
    p_initial_payment,
    p_payment_method
  ) result;
end;
$$;

revoke all on function public.complete_bill(uuid, uuid, jsonb, uuid, jsonb, numeric, text, numeric, text) from public, anon;
grant execute on function public.complete_bill(uuid, uuid, jsonb, uuid, jsonb, numeric, text, numeric, text) to authenticated;

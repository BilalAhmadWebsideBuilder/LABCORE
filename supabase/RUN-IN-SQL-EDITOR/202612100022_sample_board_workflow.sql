-- LabCore owner migration: idempotent repair object(s) for this repair batch.
-- Rollback: restore a database backup or remove only the objects added by this file after all dependent repair files are reversed.
-- Run only once on a test project, then once on the intended project when verified.

begin;

lock table public.samples in access exclusive mode;

alter table public.samples disable trigger guard_sample_mutations;

with samples_ordered as (
  select id, lab_id, row_number() over (partition by lab_id order by created_at, id) as sequence
  from public.samples
)
update public.samples sample
set barcode = 'TMP-' || replace(sample.id::text, '-', '')
from samples_ordered ordered
where ordered.id = sample.id;

with samples_ordered as (
  select id, lab_id, row_number() over (partition by lab_id order by created_at, id) as sequence
  from public.samples
)
update public.samples sample
set barcode = 'S-' || lpad(ordered.sequence::text, greatest(6, length(ordered.sequence::text)), '0')
from samples_ordered ordered
where ordered.id = sample.id;

alter table public.samples enable trigger guard_sample_mutations;

insert into public.sample_code_counters(lab_id, last_value)
select sample.lab_id, max(substring(sample.barcode from 3)::bigint)
from public.samples sample
where sample.barcode ~ '^S-[0-9]+$'
group by sample.lab_id
on conflict (lab_id)
do update set last_value = greatest(
  public.sample_code_counters.last_value,
  excluded.last_value
);

drop function public.get_lab_sample_board(uuid);

create function public.get_lab_sample_board(p_lab_id uuid)
returns table(
  sample_id uuid,
  barcode text,
  sample_status text,
  rejection_reason text,
  collected_at timestamptz,
  order_item_id uuid,
  assigned_technician_id uuid,
  technician_name text,
  assigned_doctor_id uuid,
  doctor_name text,
  order_status text,
  patient_name text,
  patient_code text,
  test_name text
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null or not public.has_lab_permission(p_lab_id, 'orders.read') then
    raise exception using errcode = '42501', message = 'Sample board access required';
  end if;

  return query
    select
      sample.id,
      sample.barcode,
      sample.status,
      sample.rejection_reason,
      sample.collected_at,
      order_item.id,
      order_item.assigned_technician_id,
      technician.full_name,
      order_item.assigned_doctor_id,
      doctor.full_name,
      order_item.status,
      patient.full_name,
      patient.patient_code,
      service.name
    from public.samples sample
    join public.order_items order_item
      on order_item.id = sample.order_item_id and order_item.lab_id = sample.lab_id
    join public.visits visit
      on visit.id = order_item.visit_id and visit.lab_id = order_item.lab_id
    join public.patients patient
      on patient.id = visit.patient_id and patient.lab_id = visit.lab_id
    join public.services service
      on service.id = order_item.service_id and service.lab_id = order_item.lab_id
    left join public.profiles technician
      on technician.id = order_item.assigned_technician_id
    left join public.profiles doctor
      on doctor.id = order_item.assigned_doctor_id
    where sample.lab_id = p_lab_id
      and public.has_order_item_access(p_lab_id, order_item.id)
    order by sample.created_at desc
    limit 500;
end;
$$;

create or replace function public.update_order_item_status(
  p_lab_id uuid,
  p_order_item_id uuid,
  p_status text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null or not public.has_lab_permission(p_lab_id, 'orders.manage') then
    raise exception using errcode = '42501', message = 'Order processing permission required';
  end if;
  if p_status not in ('in_progress', 'awaiting_doctor_review') then
    raise exception using errcode = '22023', message = 'Select a valid forward order status';
  end if;
  if not public.has_order_item_access(p_lab_id, p_order_item_id) then
    raise exception using errcode = '42501', message = 'Order is not assigned to your laboratory role';
  end if;
  update public.order_items
  set status = p_status, updated_at = now()
  where id = p_order_item_id and lab_id = p_lab_id;
  if not found then
    raise exception using errcode = 'P0002', message = 'Order was not found';
  end if;
end;
$$;

revoke all on function public.get_lab_sample_board(uuid) from public, anon;
grant execute on function public.get_lab_sample_board(uuid) to authenticated;

commit;

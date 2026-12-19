-- LabCore owner migration: idempotent repair object(s) for this repair batch.
-- Rollback: restore a database backup or remove only the objects added by this file after all dependent repair files are reversed.
-- Run only once on a test project, then once on the intended project when verified.

create or replace function public.lab_sample_pipeline(p_lab_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null or not public.has_lab_permission(p_lab_id, 'analytics.read') then
    raise exception using errcode = '42501', message = 'Analytics permission required';
  end if;

  return (
    select jsonb_build_object(
      'collected', count(*) filter (where order_item.status in ('test_scheduled','sample_collected','registered')),
      'processing', count(*) filter (where order_item.status in ('in_progress','awaiting_doctor_review','additional_information_required')),
      'done', count(*) filter (where order_item.status in ('report_available'))
    )
    from public.order_items order_item
    where order_item.lab_id = p_lab_id
  );
end;
$$;

revoke all on function public.lab_sample_pipeline(uuid) from public, anon;
grant execute on function public.lab_sample_pipeline(uuid) to authenticated;

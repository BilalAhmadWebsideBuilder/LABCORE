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
      'collected', count(*) filter (where sample.status in ('pending', 'collected')),
      'processing', count(*) filter (where sample.status = 'processing'),
      'done', count(*) filter (where sample.status = 'done')
    )
    from public.samples sample
    where sample.lab_id = p_lab_id
  );
end;
$$;

revoke all on function public.lab_sample_pipeline(uuid) from public, anon;
grant execute on function public.lab_sample_pipeline(uuid) to authenticated;

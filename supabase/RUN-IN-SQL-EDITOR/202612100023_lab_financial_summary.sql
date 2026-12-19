-- LabCore owner migration: idempotent repair object(s) for this repair batch.
-- Rollback: restore a database backup or remove only the objects added by this file after all dependent repair files are reversed.
-- Run only once on a test project, then once on the intended project when verified.

create or replace function public.lab_financial_summary(
  p_lab_id uuid,
  p_from date,
  p_to date
)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  lab_timezone text;
  range_start timestamptz;
  range_end timestamptz;
  today_start timestamptz;
  tomorrow_start timestamptz;
  result jsonb;
begin
  if auth.uid() is null or not public.has_lab_permission(p_lab_id, 'billing.read') then
    raise exception using errcode = '42501', message = 'Billing permission required';
  end if;
  if p_from is null or p_to is null or p_from > p_to or p_to - p_from > 366 then
    raise exception using errcode = '22023', message = 'Select a date range of at most 366 days';
  end if;

  select coalesce(settings.timezone, 'Asia/Karachi')
  into lab_timezone
  from public.lab_settings settings
  where settings.lab_id = p_lab_id;
  lab_timezone := coalesce(lab_timezone, 'Asia/Karachi');
  range_start := p_from::timestamp at time zone lab_timezone;
  range_end := (p_to + 1)::timestamp at time zone lab_timezone;
  today_start := date_trunc('day', now() at time zone lab_timezone) at time zone lab_timezone;
  tomorrow_start := (date_trunc('day', now() at time zone lab_timezone) + interval '1 day') at time zone lab_timezone;

  select jsonb_build_object(
    'revenue',
    (
      select coalesce(sum(payment.amount), 0)
      from public.payments payment
      join public.invoices invoice
        on invoice.id = payment.invoice_id and invoice.lab_id = payment.lab_id
      where payment.lab_id = p_lab_id
        and payment.voided_at is null
        and invoice.status not in ('void', 'credited')
        and payment.received_at >= range_start
        and payment.received_at < range_end
    ),
    'revenue_today',
    (
      select coalesce(sum(payment.amount), 0)
      from public.payments payment
      join public.invoices invoice
        on invoice.id = payment.invoice_id and invoice.lab_id = payment.lab_id
      where payment.lab_id = p_lab_id
        and payment.voided_at is null
        and invoice.status not in ('void', 'credited')
        and payment.received_at >= today_start
        and payment.received_at < tomorrow_start
    ),
    'outstanding',
    (
      select coalesce(sum(greatest(invoice.total - coalesce(paid.amount, 0), 0)), 0)
      from public.invoices invoice
      left join lateral (
        select sum(payment.amount) as amount
        from public.payments payment
        where payment.invoice_id = invoice.id
          and payment.lab_id = invoice.lab_id
          and payment.voided_at is null
      ) paid on true
      where invoice.lab_id = p_lab_id
        and invoice.status not in ('void', 'credited')
    ),
    'invoices_today',
    (
      select count(*)
      from public.invoices invoice
      where invoice.lab_id = p_lab_id
        and invoice.status not in ('void', 'credited')
        and invoice.created_at >= today_start
        and invoice.created_at < tomorrow_start
    ),
    'invoices_total',
    (
      select count(*)
      from public.invoices invoice
      where invoice.lab_id = p_lab_id
        and invoice.status not in ('void', 'credited')
    ),
    'revenue_by_department',
    coalesce((
      select jsonb_agg(jsonb_build_object('department', revenue.department, 'revenue', revenue.amount)
        order by revenue.department)
      from (
        select coalesce(nullif(item.department, ''), 'Uncategorized') as department,
          sum(payment.amount * item.line_total / nullif(invoice_items.subtotal, 0)) as amount
        from public.payments payment
        join public.invoices invoice
          on invoice.id = payment.invoice_id and invoice.lab_id = payment.lab_id
        join lateral (
          select sum(invoice_item.line_total) as subtotal
          from public.invoice_items invoice_item
          where invoice_item.invoice_id = invoice.id
            and invoice_item.lab_id = invoice.lab_id
        ) invoice_items on invoice_items.subtotal > 0
        join public.invoice_items item
          on item.invoice_id = invoice.id and item.lab_id = invoice.lab_id
        where payment.lab_id = p_lab_id
          and payment.voided_at is null
          and invoice.status not in ('void', 'credited')
          and payment.received_at >= range_start
          and payment.received_at < range_end
        group by coalesce(nullif(item.department, ''), 'Uncategorized')
      ) revenue
    ), '[]'::jsonb),
    'collections_by_day',
    coalesce((
      select jsonb_agg(jsonb_build_object('date', calendar.day::date, 'amount', coalesce(collection.amount, 0))
        order by calendar.day)
      from generate_series(p_from::timestamp, p_to::timestamp, interval '1 day') calendar(day)
      left join (
        select (payment.received_at at time zone lab_timezone)::date as day,
          sum(payment.amount) as amount
        from public.payments payment
        join public.invoices invoice
          on invoice.id = payment.invoice_id and invoice.lab_id = payment.lab_id
        where payment.lab_id = p_lab_id
          and payment.voided_at is null
          and invoice.status not in ('void', 'credited')
          and payment.received_at >= range_start
          and payment.received_at < range_end
        group by (payment.received_at at time zone lab_timezone)::date
      ) collection on collection.day = calendar.day::date
    ), '[]'::jsonb)
  )
  into result;

  return result;
end;
$$;

revoke all on function public.lab_financial_summary(uuid, date, date) from public, anon;
grant execute on function public.lab_financial_summary(uuid, date, date) to authenticated;

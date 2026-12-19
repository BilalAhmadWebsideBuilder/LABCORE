-- LabCore owner migration: idempotent repair object(s) for this repair batch.
-- Rollback: restore a database backup or remove only the objects added by this file after all dependent repair files are reversed.
-- Run only once on a test project, then once on the intended project when verified.

alter table public.services
  add column if not exists sample_type text;

alter table public.patients
  add column if not exists registration_category text not null default 'Walk-in',
  add column if not exists referring_doctor_id uuid;

alter table public.visits
  add column if not exists referring_doctor_id uuid;

alter table public.invoice_items
  add column if not exists department text not null default 'Uncategorized';

alter table public.order_items
  add column if not exists quantity integer not null default 1
  check (quantity between 1 and 20);

alter table public.patients
  add constraint patients_referring_doctor_lab_fk
  foreign key (referring_doctor_id, lab_id)
  references public.referring_doctors(id, lab_id);

alter table public.visits
  add constraint visits_referring_doctor_lab_fk
  foreign key (referring_doctor_id, lab_id)
  references public.referring_doctors(id, lab_id);

alter table public.patients
  add constraint patients_registration_category_check
  check (registration_category in ('Walk-in', 'Referred'));

create table public.sample_code_counters (
  lab_id uuid primary key references public.labs(id) on delete cascade,
  last_value bigint not null default 0 check (last_value >= 0)
);

alter table public.sample_code_counters enable row level security;
revoke all on public.sample_code_counters from public, anon, authenticated;

create or replace function public.complete_lab_invoice(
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
declare
  requested_item record;
  selected_service record;
  item_count integer;
  item_subtotal numeric(12,2);
  invoice_total numeric(12,2);
  lab_currency char(3);
  resolved_patient_id uuid := p_patient_id;
  resolved_patient_code text;
  new_visit_id uuid;
  new_invoice_id uuid;
  new_invoice_number text;
  new_visit_code text;
  new_order_item_id uuid;
  next_sample_number bigint;
  sample_unit integer;
  receipt_data jsonb;
  patient_name text;
  patient_phone text;
  patient_dob date;
  patient_gender text;
  patient_category text;
  patient_email text;
  patient_address text;
  patient_clinical_info text;
begin
  if auth.uid() is null
    or not public.has_lab_permission(p_lab_id, 'orders.manage')
    or not public.has_lab_permission(p_lab_id, 'billing.manage')
    or not public.has_lab_permission(p_lab_id, 'patients.read')
    or not public.has_lab_permission(p_lab_id, 'services.read') then
    raise exception using errcode = '42501', message = 'Test billing permission required';
  end if;

  if (p_patient_id is null) = (p_new_patient is null) then
    raise exception using errcode = '22023', message = 'Select an existing patient or provide new patient details';
  end if;
  if p_items is null or jsonb_typeof(p_items) <> 'array' then
    raise exception using errcode = '22023', message = 'Selected tests are invalid';
  end if;
  if jsonb_array_length(p_items) not between 1 and 100 then
    raise exception using errcode = '22023', message = 'Select between 1 and 100 tests';
  end if;
  if exists (
    select 1
    from jsonb_to_recordset(p_items) as requested(service_id uuid, quantity integer)
    group by requested.service_id
    having count(*) > 1
  ) then
    raise exception using errcode = '22023', message = 'Each test must appear once with its quantity';
  end if;
  if exists (
    select 1
    from jsonb_to_recordset(p_items) as requested(service_id uuid, quantity integer)
    where requested.service_id is null or requested.quantity not between 1 and 20
  ) then
    raise exception using errcode = '22023', message = 'Each test quantity must be between 1 and 20';
  end if;
  if p_discount is null or p_discount < 0
    or p_initial_payment is null or p_initial_payment < 0 then
    raise exception using errcode = '22023', message = 'Discount and payment must not be negative';
  end if;
  if coalesce(p_discount, 0) > 0 and (
    not public.has_lab_permission(p_lab_id, 'billing.discount')
    or length(btrim(coalesce(p_discount_reason, ''))) not between 2 and 240
  ) then
    raise exception using errcode = '42501', message = 'A discount permission and reason are required';
  end if;
  if p_payment_method is null
    or p_payment_method not in ('cash','card','bank_transfer','mobile_wallet','other') then
    raise exception using errcode = '22023', message = 'Select a valid payment method';
  end if;
  if p_referring_doctor_id is not null and not exists (
    select 1 from public.referring_doctors doctor
    where doctor.id = p_referring_doctor_id
      and doctor.lab_id = p_lab_id
      and doctor.deleted_at is null
  ) then
    raise exception using errcode = '22023', message = 'Select a referring doctor from this laboratory';
  end if;

  select count(*), coalesce(sum(service.price * requested.quantity), 0)
  into item_count, item_subtotal
  from jsonb_to_recordset(p_items) as requested(service_id uuid, quantity integer)
  join public.services service
    on service.id = requested.service_id
   and service.lab_id = p_lab_id
   and service.active
   and service.deleted_at is null;
  if item_count <> jsonb_array_length(p_items) then
    raise exception using errcode = '22023', message = 'One or more selected tests are unavailable';
  end if;

  select settings.currency into lab_currency
  from public.lab_settings settings
  where settings.lab_id = p_lab_id;
  if lab_currency is null then
    raise exception using errcode = 'P0002', message = 'Laboratory billing settings are missing';
  end if;
  if p_discount > item_subtotal then
    raise exception using errcode = '22023', message = 'Discount must not exceed the subtotal';
  end if;
  invoice_total := item_subtotal - p_discount;
  if p_initial_payment > invoice_total then
    raise exception using errcode = '22023', message = 'Payment must not exceed the invoice total';
  end if;

  if p_new_patient is not null then
    if not public.has_lab_permission(p_lab_id, 'patients.write') then
      raise exception using errcode = '42501', message = 'Patient registration permission required';
    end if;
    if jsonb_typeof(p_new_patient) <> 'object' then
      raise exception using errcode = '22023', message = 'New patient details are invalid';
    end if;

    patient_name := nullif(btrim(p_new_patient ->> 'full_name'), '');
    patient_phone := nullif(btrim(p_new_patient ->> 'phone'), '');
    patient_dob := nullif(p_new_patient ->> 'date_of_birth', '')::date;
    patient_gender := nullif(p_new_patient ->> 'gender', '');
    patient_category := coalesce(nullif(p_new_patient ->> 'category', ''), 'Walk-in');
    patient_email := nullif(btrim(p_new_patient ->> 'email'), '');
    patient_address := nullif(btrim(p_new_patient ->> 'address'), '');
    patient_clinical_info := nullif(btrim(p_new_patient ->> 'clinical_info'), '');

    if patient_name is null or length(patient_name) not between 2 and 120
      or patient_phone is null or length(patient_phone) not between 5 and 32
      or patient_category not in ('Walk-in','Referred')
      or (patient_gender is not null and patient_gender not in ('female','male','other','prefer_not_to_say'))
      or (patient_email is not null and (length(patient_email) > 254 or patient_email !~* '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$'))
      or (patient_address is not null and length(patient_address) > 500)
      or (patient_clinical_info is not null and length(patient_clinical_info) > 2000) then
      raise exception using errcode = '22023', message = 'New patient details are invalid';
    end if;
    if patient_dob is not null
      and (patient_dob > current_date or patient_dob < current_date - interval '120 years') then
      raise exception using errcode = '22023', message = 'Date of birth is outside the accepted range';
    end if;
    if patient_category = 'Referred' and p_referring_doctor_id is null then
      raise exception using errcode = '22023', message = 'Select a referring doctor for a referred patient';
    end if;

    insert into public.patients(
      lab_id, patient_code, full_name, phone, date_of_birth, gender,
      registration_category, referring_doctor_id
    )
    values (
      p_lab_id, '', patient_name, patient_phone, patient_dob, patient_gender,
      patient_category, p_referring_doctor_id
    )
    returning id, patients.patient_code into resolved_patient_id, resolved_patient_code;

    if patient_email is not null then
      insert into public.patient_contacts(lab_id, patient_id, contact_type, value, is_primary)
      values (p_lab_id, resolved_patient_id, 'email', patient_email, true);
    end if;
    if patient_address is not null then
      insert into public.patient_contacts(lab_id, patient_id, contact_type, value, is_primary)
      values (p_lab_id, resolved_patient_id, 'address', patient_address, true);
    end if;
    if patient_clinical_info is not null then
      insert into public.patient_notes(lab_id, patient_id, author_id, note, visibility)
      values (p_lab_id, resolved_patient_id, auth.uid(), patient_clinical_info, 'clinical');
    end if;
  else
    select patient.patient_code into resolved_patient_code
    from public.patients patient
    where patient.id = p_patient_id
      and patient.lab_id = p_lab_id
      and patient.deleted_at is null;
    if not found then
      raise exception using errcode = '22023', message = 'Patient is unavailable in this laboratory';
    end if;
    if p_referring_doctor_id is not null then
      update public.patients
      set referring_doctor_id = p_referring_doctor_id,
          registration_category = 'Referred',
          updated_at = now()
      where id = p_patient_id and lab_id = p_lab_id;
    end if;
  end if;

  new_visit_code := 'V-' || to_char(now(), 'YYYYMMDD') || '-' ||
    upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));
  insert into public.visits(lab_id, patient_id, visit_code, registered_by, referring_doctor_id)
  values (p_lab_id, resolved_patient_id, new_visit_code, auth.uid(), p_referring_doctor_id)
  returning id into new_visit_id;

  insert into public.invoices(
    lab_id, patient_id, visit_id, invoice_number, currency, subtotal,
    discount, discount_reason, tax, total, status, created_by
  )
  values (
    p_lab_id, resolved_patient_id, new_visit_id, '', lab_currency, item_subtotal,
    p_discount, nullif(btrim(p_discount_reason), ''), 0, invoice_total, 'open', auth.uid()
  )
  returning id, invoices.invoice_number into new_invoice_id, new_invoice_number;

  for requested_item in
    select requested.service_id, requested.quantity, service.name, service.price,
      coalesce(category.name, 'Uncategorized') as department
    from jsonb_to_recordset(p_items) as requested(service_id uuid, quantity integer)
    join public.services service
      on service.id = requested.service_id
     and service.lab_id = p_lab_id
     and service.active
     and service.deleted_at is null
    left join public.service_categories category
      on category.id = service.category_id and category.lab_id = service.lab_id
    order by service.name
  loop
    insert into public.order_items(lab_id, visit_id, service_id, quantity, price)
    values (p_lab_id, new_visit_id, requested_item.service_id, requested_item.quantity, requested_item.price)
    returning id into new_order_item_id;

    insert into public.invoice_items(
      lab_id, invoice_id, order_item_id, description, department,
      quantity, unit_price, line_total
    )
    values (
      p_lab_id, new_invoice_id, new_order_item_id, requested_item.name,
      requested_item.department, requested_item.quantity, requested_item.price,
      requested_item.price * requested_item.quantity
    );

    for sample_unit in 1..requested_item.quantity loop
      insert into public.sample_code_counters(lab_id, last_value)
      select p_lab_id, coalesce(max(substring(sample.barcode from 3)::bigint), 0) + 1
      from public.samples sample
      where sample.lab_id = p_lab_id and sample.barcode ~ '^S-[0-9]+$'
      on conflict (lab_id)
      do update set last_value = public.sample_code_counters.last_value + 1
      returning last_value into next_sample_number;

      insert into public.samples(lab_id, order_item_id, barcode)
      values (p_lab_id, new_order_item_id, 'S-' || lpad(next_sample_number::text, 6, '0'));
    end loop;

    update public.order_items
    set status = 'test_scheduled', updated_at = now()
    where id = new_order_item_id and lab_id = p_lab_id;

    insert into public.report_results(lab_id, patient_id, order_item_id, result_text, status)
    values (p_lab_id, resolved_patient_id, new_order_item_id, '', 'awaiting_result');
  end loop;

  if p_initial_payment > 0 then
    insert into public.payments(lab_id, invoice_id, amount, method, received_by)
    values (p_lab_id, new_invoice_id, p_initial_payment, p_payment_method, auth.uid())
    returning id into new_order_item_id;

    insert into public.receipts(lab_id, invoice_id, payment_id, receipt_number)
    values (
      p_lab_id, new_invoice_id, new_order_item_id,
      'R-' || to_char(now(), 'YYYYMMDD') || '-' ||
        upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8))
    );
  end if;

  insert into public.audit_logs(lab_id, actor_id, action, entity_type, entity_id, after_redacted)
  values (
    p_lab_id, auth.uid(), 'invoice.created', 'invoice', new_invoice_id::text,
    jsonb_build_object('invoice_number', new_invoice_number, 'item_count', item_count, 'total', invoice_total)
  );

  select jsonb_build_object(
    'lab', jsonb_build_object(
      'name', lab.name,
      'address', coalesce(lab.address, ''),
      'city', coalesce(lab.city, ''),
      'phone', coalesce(lab.phone, ''),
      'email', coalesce(lab.email, ''),
      'logoPath', lab.logo_path
    ),
    'invoice', jsonb_build_object(
      'no', invoice.invoice_number,
      'issuedAt', to_char(invoice.created_at at time zone coalesce(settings.timezone, 'UTC'), 'DD Mon YYYY, HH12:MI AM'),
      'paymentMethod', case latest_payment.method
        when 'bank_transfer' then 'Bank transfer'
        when 'mobile_wallet' then 'Mobile wallet'
        when 'cash' then 'Cash'
        when 'card' then 'Card'
        when 'other' then 'Other'
        else 'Unpaid'
      end,
      'paymentStatus', case
        when coalesce(payment_totals.paid, 0) >= invoice.total and invoice.total > 0 then 'Paid'
        when coalesce(payment_totals.paid, 0) > 0 then 'Partially Paid'
        else 'Unpaid'
      end,
      'cashier', coalesce(actor.full_name, '')
    ),
    'patient', jsonb_build_object(
      'name', patient.full_name,
      'patientId', patient.patient_code,
      'age', coalesce(extract(year from age(current_date, patient.date_of_birth))::integer::text, 'Not provided'),
      'gender', case patient.gender
        when 'female' then 'Female'
        when 'male' then 'Male'
        when 'other' then 'Other'
        when 'prefer_not_to_say' then 'Prefer not to say'
        else 'Not provided'
      end,
      'phone', coalesce(patient.phone, ''),
      'address', coalesce(patient_address.value, ''),
      'referredBy', coalesce(referring_doctor.full_name, ''),
      'category', patient.registration_category,
      'registeredAt', to_char(patient.created_at at time zone coalesce(settings.timezone, 'UTC'), 'DD Mon YYYY, HH12:MI AM')
    ),
    'items', coalesce((
      select jsonb_agg(jsonb_build_object(
        'name', item.description,
        'department', item.department,
        'qty', item.quantity,
        'price', item.unit_price,
        'eta', case
          when service.turnaround_minutes is null then ''
          else service.turnaround_minutes::text || ' minutes'
        end
      ) order by item.created_at, item.id)
      from public.invoice_items item
      left join public.order_items order_item
        on order_item.id = item.order_item_id and order_item.lab_id = item.lab_id
      left join public.services service
        on service.id = order_item.service_id and service.lab_id = order_item.lab_id
      where item.lab_id = invoice.lab_id and item.invoice_id = invoice.id
    ), '[]'::jsonb),
    'totals', jsonb_build_object(
      'subtotal', invoice.subtotal,
      'discount', invoice.discount,
      'total', invoice.total,
      'paid', coalesce(payment_totals.paid, 0),
      'balance', greatest(invoice.total - coalesce(payment_totals.paid, 0), 0)
    ),
    'currency', trim(invoice.currency),
    'footer', jsonb_build_object(
      'terms', '[]'::jsonb,
      'thankYou', 'Thank you for choosing us.'
    )
  )
  into receipt_data
  from public.invoices invoice
  join public.labs lab on lab.id = invoice.lab_id
  join public.patients patient on patient.id = invoice.patient_id and patient.lab_id = invoice.lab_id
  left join public.lab_settings settings on settings.lab_id = invoice.lab_id
  left join public.profiles actor on actor.id = auth.uid()
  left join public.referring_doctors referring_doctor
    on referring_doctor.id = patient.referring_doctor_id and referring_doctor.lab_id = patient.lab_id
  left join lateral (
    select contact.value
    from public.patient_contacts contact
    where contact.lab_id = patient.lab_id
      and contact.patient_id = patient.id
      and contact.contact_type = 'address'
    order by contact.is_primary desc, contact.created_at
    limit 1
  ) patient_address on true
  left join lateral (
    select coalesce(sum(payment.amount), 0) as paid
    from public.payments payment
    where payment.lab_id = invoice.lab_id
      and payment.invoice_id = invoice.id
      and payment.voided_at is null
  ) payment_totals on true
  left join lateral (
    select payment.method
    from public.payments payment
    where payment.lab_id = invoice.lab_id
      and payment.invoice_id = invoice.id
      and payment.voided_at is null
    order by payment.received_at desc, payment.id desc
    limit 1
  ) latest_payment on true
  where invoice.id = new_invoice_id and invoice.lab_id = p_lab_id;

  return query select new_invoice_id, new_invoice_number, resolved_patient_id,
    resolved_patient_code, new_visit_code, receipt_data;
end;
$$;

revoke all on function public.complete_lab_invoice(uuid, uuid, jsonb, uuid, jsonb, numeric, text, numeric, text)
  from public, anon;
grant execute on function public.complete_lab_invoice(uuid, uuid, jsonb, uuid, jsonb, numeric, text, numeric, text)
  to authenticated;

create or replace function public.search_lab_patients(p_lab_id uuid, p_query text)
returns table(patient_id uuid, patient_code text, full_name text, phone text, date_of_birth date, gender text)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  search_text text := nullif(btrim(coalesce(p_query, '')), '');
begin
  if auth.uid() is null or not public.has_lab_permission(p_lab_id, 'patients.read') then
    raise exception using errcode = '42501', message = 'Patient search permission required';
  end if;
  if length(coalesce(search_text, '')) > 120 then
    raise exception using errcode = '22023', message = 'Patient search text is too long';
  end if;
  if search_text is null then
    return;
  end if;

  return query
  select patient.id, patient.patient_code, patient.full_name, patient.phone,
    patient.date_of_birth, patient.gender
  from public.patients patient
  where patient.lab_id = p_lab_id
    and patient.deleted_at is null
    and (
      patient.full_name ilike '%' || search_text || '%'
      or patient.patient_code ilike '%' || search_text || '%'
      or coalesce(patient.phone, '') ilike '%' || search_text || '%'
    )
  order by patient.full_name
  limit 20;
end;
$$;

revoke all on function public.search_lab_patients(uuid, text) from public, anon;
grant execute on function public.search_lab_patients(uuid, text) to authenticated;

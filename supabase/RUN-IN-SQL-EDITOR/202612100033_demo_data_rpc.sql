-- LabCore owner migration: idempotent repair object(s) for this repair batch.
-- Rollback: restore a database backup or remove only the objects added by this file after all dependent repair files are reversed.
-- Run only once on a test project, then once on the intended project when verified.

create or replace function public.load_demo_data(p_lab uuid, p_payload jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  inserted_departments integer := 0;
  inserted_tests integer := 0;
  inserted_patients integer := 0;
  inserted_doctors integer := 0;
  inserted_reagents integer := 0;
  inserted_expenses integer := 0;
begin
  if auth.uid() is null or not public.has_permission(p_lab, 'demo.manage') then
    raise exception using errcode = '42501', message = 'Demo data management permission required';
  end if;
  if p_payload is null or jsonb_typeof(p_payload) <> 'object' then
    raise exception using errcode = '22023', message = 'Demo payload is required';
  end if;

  insert into public.service_categories(lab_id, name, sort_order, is_demo, demo_key)
  select p_lab,
    department->>'name',
    coalesce((department->>'sort_order')::integer, 0),
    true,
    'department:' || (department->>'key')
  from jsonb_array_elements(coalesce(p_payload->'departments', '[]'::jsonb)) department
  on conflict (lab_id, demo_key) where demo_key is not null do update
  set name = excluded.name, sort_order = excluded.sort_order, is_demo = true;
  get diagnostics inserted_departments = row_count;

  insert into public.services(lab_id, category_id, code, name, description, service_type, price,
    duration_minutes, turnaround_minutes, preparation_instructions, sample_type,
    active, patient_visible, is_demo, demo_key)
  select p_lab,
    category.id,
    'DEMO-' || test->>'code',
    test->>'name',
    test->>'description',
    'laboratory',
    (test->>'price')::numeric,
    15,
    ((test->>'etaHours')::integer * 60),
    case when coalesce(test->>'fasting','false')='true' then 'Fasting required' else null end,
    test->>'sample',
    true,
    true,
    true,
    'test:' || (test->>'code')
  from jsonb_array_elements(coalesce(p_payload->'tests', '[]'::jsonb)) test
  left join public.service_categories category
    on category.lab_id = p_lab
   and category.demo_key = 'department:' || (test->>'dept')
  on conflict (lab_id, code) do update
  set name = excluded.name,
      description = excluded.description,
      price = excluded.price,
      turnaround_minutes = excluded.turnaround_minutes,
      preparation_instructions = excluded.preparation_instructions,
      sample_type = excluded.sample_type,
      category_id = excluded.category_id,
      active = true,
      patient_visible = true,
      is_demo = true,
      demo_key = excluded.demo_key;
  get diagnostics inserted_tests = row_count;

  insert into public.referring_doctors(lab_id, full_name, clinic, specialty, phone, commission_percent, is_demo, demo_key)
  select p_lab,
    doctor->>'name',
    doctor->>'clinic',
    doctor->>'specialty',
    doctor->>'phone',
    (doctor->>'commissionPct')::numeric,
    true,
    'doctor:' || (doctor->>'key')
  from jsonb_array_elements(coalesce(p_payload->'doctors', '[]'::jsonb)) doctor
  on conflict (lab_id, demo_key) where demo_key is not null do update
  set full_name=excluded.full_name, clinic=excluded.clinic, specialty=excluded.specialty,
      phone=excluded.phone, commission_percent=excluded.commission_percent, is_demo=true;
  get diagnostics inserted_doctors = row_count;

  insert into public.patients(lab_id, patient_code, full_name, phone, date_of_birth, gender,
    registration_category, referring_doctor_id, is_demo, demo_key)
  select p_lab,
    'DEMO-' || upper(replace(patient->>'key','-','')),
    patient->>'name',
    patient->>'phone',
    (current_date - ((patient->>'age')::integer * interval '1 year'))::date,
    lower(patient->>'gender'),
    coalesce(patient->>'category','Walk-in'),
    doctor.id,
    true,
    'patient:' || (patient->>'key')
  from jsonb_array_elements(coalesce(p_payload->'patients', '[]'::jsonb)) patient
  left join public.referring_doctors doctor
    on doctor.lab_id=p_lab and doctor.demo_key='doctor:' || (patient->>'doctor')
  on conflict (lab_id, patient_code) do update
  set full_name=excluded.full_name, phone=excluded.phone,
      date_of_birth=excluded.date_of_birth, gender=excluded.gender,
      registration_category=excluded.registration_category,
      referring_doctor_id=excluded.referring_doctor_id,
      is_demo=true, demo_key=excluded.demo_key;
  get diagnostics inserted_patients = row_count;

  insert into public.reagent_stock(lab_id, name, quantity, reorder_level, expiry_date,
    supplier, batch_number, unit_price, storage, is_demo, demo_key)
  select p_lab,
    reagent->>'name',
    (reagent->>'qty')::numeric,
    (reagent->>'reorder')::numeric,
    current_date + ((reagent->>'expiresInDays')::integer),
    reagent->>'supplier',
    'DEMO-' || upper(reagent->>'key'),
    (reagent->>'unitPrice')::numeric,
    reagent->>'storage',
    true,
    'reagent:' || (reagent->>'key')
  from jsonb_array_elements(coalesce(p_payload->'reagents', '[]'::jsonb)) reagent
  on conflict (lab_id, demo_key) where demo_key is not null do update
  set name=excluded.name, quantity=excluded.quantity, reorder_level=excluded.reorder_level,
      expiry_date=excluded.expiry_date, supplier=excluded.supplier,
      batch_number=excluded.batch_number, unit_price=excluded.unit_price,
      storage=excluded.storage, is_demo=true;
  get diagnostics inserted_reagents = row_count;

  insert into public.expenses(lab_id, expense_date, category, note, amount, paid_via,
    receipt_number, created_by, is_demo, demo_key)
  select p_lab,
    current_date - ((expense->>'daysAgo')::integer),
    expense->>'category',
    expense->>'note',
    (expense->>'amount')::numeric,
    case lower(expense->>'via')
      when 'bank' then 'bank_transfer'
      when 'cash' then 'cash'
      when 'card' then 'card'
      else 'other'
    end,
    'DEMO-' || upper(expense->>'key'),
    auth.uid(),
    true,
    'expense:' || (expense->>'key')
  from jsonb_array_elements(coalesce(p_payload->'expenses', '[]'::jsonb)) expense
  on conflict (lab_id, demo_key) where demo_key is not null do update
  set expense_date=excluded.expense_date, category=excluded.category, note=excluded.note,
      amount=excluded.amount, paid_via=excluded.paid_via, is_demo=true;
  get diagnostics inserted_expenses = row_count;

  insert into public.audit_logs(lab_id, actor_id, action, entity_type, after_redacted)
  values (p_lab, auth.uid(), 'demo.load', 'lab', jsonb_build_object(
    'departments', inserted_departments,
    'tests', inserted_tests,
    'patients', inserted_patients,
    'doctors', inserted_doctors,
    'reagents', inserted_reagents,
    'expenses', inserted_expenses
  ));

  return jsonb_build_object(
    'ok', true,
    'departments', inserted_departments,
    'tests', inserted_tests,
    'patients', inserted_patients,
    'doctors', inserted_doctors,
    'reagents', inserted_reagents,
    'expenses', inserted_expenses
  );
end;
$$;

create or replace function public.remove_demo_data(p_lab uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  removed integer := 0;
begin
  if auth.uid() is null or not public.has_permission(p_lab, 'demo.manage') then
    raise exception using errcode = '42501', message = 'Demo data management permission required';
  end if;

  delete from public.payments where lab_id=p_lab and is_demo;
  get diagnostics removed=row_count;
  delete from public.receipts where lab_id=p_lab and is_demo;
  delete from public.invoice_items where lab_id=p_lab and is_demo;
  delete from public.invoices where lab_id=p_lab and is_demo;
  delete from public.report_results where lab_id=p_lab and is_demo;
  delete from public.samples where lab_id=p_lab and is_demo;
  delete from public.order_items where lab_id=p_lab and is_demo;
  delete from public.visits where lab_id=p_lab and is_demo;
  delete from public.expenses where lab_id=p_lab and is_demo;
  delete from public.reagent_stock where lab_id=p_lab and is_demo;
  delete from public.patients
  where lab_id=p_lab and is_demo
    and not exists (select 1 from public.invoices i where i.lab_id=p_lab and i.patient_id=patients.id)
    and not exists (select 1 from public.visits v where v.lab_id=p_lab and v.patient_id=patients.id);
  delete from public.referring_doctors
  where lab_id=p_lab and is_demo
    and not exists (select 1 from public.patients p where p.lab_id=p_lab and p.referring_doctor_id=referring_doctors.id);
  delete from public.services
  where lab_id=p_lab and is_demo
    and not exists (select 1 from public.order_items oi where oi.lab_id=p_lab and oi.service_id=services.id);
  delete from public.service_categories
  where lab_id=p_lab and is_demo
    and not exists (select 1 from public.services s where s.lab_id=p_lab and s.category_id=service_categories.id);

  insert into public.audit_logs(lab_id, actor_id, action, entity_type, after_redacted)
  values (p_lab, auth.uid(), 'demo.remove', 'lab', jsonb_build_object('ok', true));
  return jsonb_build_object('ok', true, 'removed_payments', removed);
end;
$$;

revoke all on function public.load_demo_data(uuid, jsonb), public.remove_demo_data(uuid) from public, anon;
grant execute on function public.load_demo_data(uuid, jsonb), public.remove_demo_data(uuid) to authenticated;

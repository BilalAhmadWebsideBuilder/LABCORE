-- LabCore owner migration: idempotent repair object(s) for this repair batch.
-- Rollback: restore a database backup or remove only the objects added by this file after all dependent repair files are reversed.
-- Run only once on a test project, then once on the intended project when verified.

create or replace function public.save_lab_reagent(
  p_lab_id uuid,
  p_id uuid,
  p_values jsonb
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  reagent_name text;
  saved_id uuid;
  item_initial_quantity numeric(12,2);
  item_reorder_level numeric(12,2);
  item_unit_price numeric(12,2);
  expiry date;
begin
  if auth.uid() is null or not public.has_lab_permission(p_lab_id, 'inventory.manage') then
    raise exception using errcode = '42501', message = 'Inventory management permission required';
  end if;
  if p_values is null or jsonb_typeof(p_values) <> 'object' then
    raise exception using errcode = '22023', message = 'Valid reagent details are required';
  end if;

  reagent_name := nullif(btrim(p_values ->> 'name'), '');
  item_initial_quantity := coalesce(nullif(p_values ->> 'initial_quantity', '')::numeric, 0);
  item_reorder_level := coalesce(nullif(p_values ->> 'reorder_level', '')::numeric, 0);
  item_unit_price := coalesce(nullif(p_values ->> 'unit_price', '')::numeric, 0);
  expiry := nullif(p_values ->> 'expiry_date', '')::date;
  if reagent_name is null or length(reagent_name) > 120
    or item_initial_quantity < 0
    or item_reorder_level < 0
    or item_unit_price < 0 then
    raise exception using errcode = '22023', message = 'Reagent details are invalid';
  end if;

  if p_id is null then
    insert into public.reagent_stock(
      lab_id, name, quantity, reorder_level, expiry_date, supplier,
      batch_number, unit_price, storage
    )
    values (
      p_lab_id, reagent_name, 0, item_reorder_level, expiry,
      nullif(btrim(p_values ->> 'supplier'), ''),
      nullif(btrim(p_values ->> 'batch_number'), ''),
      item_unit_price,
      nullif(btrim(p_values ->> 'storage'), '')
    )
    returning id into saved_id;

    if item_initial_quantity > 0 then
      perform public.record_lab_reagent_movement(
        p_lab_id,
        saved_id,
        'received',
        item_initial_quantity,
        'Opening stock',
        nullif(btrim(p_values ->> 'batch_number'), '')
      );
    end if;
  else
    update public.reagent_stock
    set name = reagent_name,
        reorder_level = item_reorder_level,
        expiry_date = expiry,
        supplier = nullif(btrim(p_values ->> 'supplier'), ''),
        batch_number = nullif(btrim(p_values ->> 'batch_number'), ''),
        unit_price = item_unit_price,
        storage = nullif(btrim(p_values ->> 'storage'), ''),
        updated_at = now()
    where id = p_id and lab_id = p_lab_id and deleted_at is null
    returning id into saved_id;
  end if;

  if saved_id is null then
    raise exception using errcode = 'P0002', message = 'Reagent not found in this laboratory';
  end if;
  return saved_id;
end;
$$;

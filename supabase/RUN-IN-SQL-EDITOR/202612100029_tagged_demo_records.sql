-- LabCore owner migration: idempotent repair object(s) for this repair batch.
-- Rollback: restore a database backup or remove only the objects added by this file after all dependent repair files are reversed.
-- Run only once on a test project, then once on the intended project when verified.

alter table public.service_categories
  add column if not exists is_demo boolean not null default false,
  add column if not exists demo_key text;
alter table public.services
  add column if not exists is_demo boolean not null default false,
  add column if not exists demo_key text;
alter table public.referring_doctors
  add column if not exists is_demo boolean not null default false,
  add column if not exists demo_key text;
alter table public.patients
  add column if not exists is_demo boolean not null default false,
  add column if not exists demo_key text;
alter table public.patient_notes
  add column if not exists is_demo boolean not null default false,
  add column if not exists demo_key text;
alter table public.reagent_stock
  add column if not exists is_demo boolean not null default false,
  add column if not exists demo_key text;
alter table public.expenses
  add column if not exists is_demo boolean not null default false,
  add column if not exists demo_key text;
alter table public.visits
  add column if not exists is_demo boolean not null default false,
  add column if not exists demo_key text;
alter table public.order_items
  add column if not exists is_demo boolean not null default false,
  add column if not exists demo_key text;
alter table public.samples
  add column if not exists is_demo boolean not null default false,
  add column if not exists demo_key text;
alter table public.invoices
  add column if not exists is_demo boolean not null default false,
  add column if not exists demo_key text;
alter table public.invoice_items
  add column if not exists is_demo boolean not null default false,
  add column if not exists demo_key text;
alter table public.payments
  add column if not exists is_demo boolean not null default false,
  add column if not exists demo_key text;
alter table public.receipts
  add column if not exists is_demo boolean not null default false,
  add column if not exists demo_key text;
alter table public.report_results
  add column if not exists is_demo boolean not null default false,
  add column if not exists demo_key text;
alter table public.reports
  add column if not exists is_demo boolean not null default false,
  add column if not exists demo_key text;
alter table public.reagent_stock_movements
  add column if not exists is_demo boolean not null default false,
  add column if not exists demo_key text;

create unique index if not exists service_categories_demo_key_uq
  on public.service_categories(lab_id, demo_key) where demo_key is not null;
create unique index if not exists services_demo_key_uq
  on public.services(lab_id, demo_key) where demo_key is not null;
create unique index if not exists referring_doctors_demo_key_uq
  on public.referring_doctors(lab_id, demo_key) where demo_key is not null;
create unique index if not exists patients_demo_key_uq
  on public.patients(lab_id, demo_key) where demo_key is not null;
create unique index if not exists patient_notes_demo_key_uq
  on public.patient_notes(lab_id, demo_key) where demo_key is not null;
create unique index if not exists reagent_stock_demo_key_uq
  on public.reagent_stock(lab_id, demo_key) where demo_key is not null;
create unique index if not exists expenses_demo_key_uq
  on public.expenses(lab_id, demo_key) where demo_key is not null;
create unique index if not exists visits_demo_key_uq
  on public.visits(lab_id, demo_key) where demo_key is not null;
create unique index if not exists order_items_demo_key_uq
  on public.order_items(lab_id, demo_key) where demo_key is not null;
create unique index if not exists samples_demo_key_uq
  on public.samples(lab_id, demo_key) where demo_key is not null;
create unique index if not exists invoices_demo_key_uq
  on public.invoices(lab_id, demo_key) where demo_key is not null;
create unique index if not exists invoice_items_demo_key_uq
  on public.invoice_items(lab_id, demo_key) where demo_key is not null;
create unique index if not exists payments_demo_key_uq
  on public.payments(lab_id, demo_key) where demo_key is not null;
create unique index if not exists receipts_demo_key_uq
  on public.receipts(lab_id, demo_key) where demo_key is not null;
create unique index if not exists report_results_demo_key_uq
  on public.report_results(lab_id, demo_key) where demo_key is not null;
create unique index if not exists reports_demo_key_uq
  on public.reports(lab_id, demo_key) where demo_key is not null;
create unique index if not exists reagent_stock_movements_demo_key_uq
  on public.reagent_stock_movements(lab_id, demo_key) where demo_key is not null;

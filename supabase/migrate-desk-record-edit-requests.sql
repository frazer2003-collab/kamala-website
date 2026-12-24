-- Desk record edit requests: desk staff propose Laundry / Trips / Expenses
-- changes; the admin login confirms or rejects them on Home.

create table if not exists public.desk_record_edit_requests (
  id uuid primary key default gen_random_uuid(),
  property_id text not null default 'kamala' check (length(trim(property_id)) > 0),
  record_kind text not null check (record_kind in ('laundry', 'trip', 'expense')),
  record_id text not null check (length(trim(record_id)) > 0),
  record_label text not null check (length(trim(record_label)) > 0),
  previous jsonb,
  proposed jsonb not null,
  requested_by text not null check (length(trim(requested_by)) > 0),
  status text not null default 'pending' check (status in ('pending', 'confirmed', 'rejected', 'cancelled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (property_id, id)
);

create unique index if not exists desk_record_edit_requests_pending_record_idx
  on public.desk_record_edit_requests (property_id, record_kind, record_id)
  where status = 'pending';

create index if not exists desk_record_edit_requests_pending_created_idx
  on public.desk_record_edit_requests (property_id, created_at desc)
  where status = 'pending';

alter table public.desk_record_edit_requests enable row level security;

revoke all on table public.desk_record_edit_requests from anon, authenticated;
grant all on table public.desk_record_edit_requests to service_role;

comment on table public.desk_record_edit_requests is
  'Desk-user proposed edits to laundry, trip, and expense records awaiting admin confirm or reject.';

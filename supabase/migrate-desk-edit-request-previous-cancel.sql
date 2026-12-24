-- Desk edit requests: keep the old values, and let desk cancel a pending request.
-- Run once in the Supabase SQL editor on the live database.
-- If desk_record_edit_requests does not exist yet, run
-- migrate-desk-record-edit-requests.sql first.

alter table public.desk_record_edit_requests
  add column if not exists previous jsonb;

alter table public.desk_record_edit_requests
  drop constraint if exists desk_record_edit_requests_status_check;

alter table public.desk_record_edit_requests
  add constraint desk_record_edit_requests_status_check
  check (status in ('pending', 'confirmed', 'rejected', 'cancelled'));

comment on column public.desk_record_edit_requests.previous is
  'Record values at the time the desk edit request was sent.';

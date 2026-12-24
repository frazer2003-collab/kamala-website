-- Default-closed guest booking months, with a one-time start:
-- months through April 2027 begin open, unless staff already closed them.
-- Later months begin closed. Safe to re-run: seeds only while ready is false.

alter table public.property_settings
  add column if not exists guest_closed_booking_months text[] not null default '{}';

alter table public.property_settings
  add column if not exists guest_open_booking_months text[] not null default '{}';

alter table public.property_settings
  add column if not exists guest_booking_open_months_ready boolean not null default false;

update public.property_settings
set
  guest_open_booking_months = coalesce((
    select array_agg(month_key order by month_key)
    from (
      select to_char(month_start, 'YYYY-MM') as month_key
      from generate_series(date '2026-01-01', date '2027-04-01', interval '1 month') as month_start
    ) months
    where month_key <> all (coalesce(guest_closed_booking_months, '{}'::text[]))
  ), '{}'::text[]),
  guest_booking_open_months_ready = true,
  updated_at = now()
where id = 'default'
  and guest_booking_open_months_ready = false;

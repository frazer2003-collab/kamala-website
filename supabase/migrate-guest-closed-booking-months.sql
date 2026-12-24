-- Months staff have closed for guest home bookings.
-- Empty array keeps every current bookable month open until staff change it.
alter table public.property_settings
  add column if not exists guest_closed_booking_months text[] not null default '{}';

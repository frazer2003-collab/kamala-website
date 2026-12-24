-- Trips & Tours: unpaid/paid status, tour cost, and tour commission.

alter table public.desk_tour_sales
  add column if not exists paid_status text not null default 'unpaid';

alter table public.desk_tour_sales
  drop constraint if exists desk_tour_sales_paid_status_check;

alter table public.desk_tour_sales
  add constraint desk_tour_sales_paid_status_check
  check (paid_status in ('unpaid', 'paid'));

alter table public.desk_tour_sales
  add column if not exists tour_cost_satang bigint not null default 0;

alter table public.desk_tour_sales
  drop constraint if exists desk_tour_sales_tour_cost_satang_check;

alter table public.desk_tour_sales
  add constraint desk_tour_sales_tour_cost_satang_check
  check (tour_cost_satang >= 0);

alter table public.desk_tour_sales
  add column if not exists commission_satang bigint not null default 0;

alter table public.desk_tour_sales
  drop constraint if exists desk_tour_sales_commission_satang_check;

alter table public.desk_tour_sales
  add constraint desk_tour_sales_commission_satang_check
  check (commission_satang >= 0);

update public.desk_tour_sales
set paid_status = case
  when payment_status = 'unpaid' then 'unpaid'
  else 'paid'
end
where paid_status = 'unpaid'
  and payment_status <> 'unpaid';

comment on column public.desk_tour_sales.paid_status is
  'Whether the trip sale is unpaid or paid.';
comment on column public.desk_tour_sales.tour_cost_satang is
  'Tour cost in satang.';
comment on column public.desk_tour_sales.commission_satang is
  'Tour commission in satang.';

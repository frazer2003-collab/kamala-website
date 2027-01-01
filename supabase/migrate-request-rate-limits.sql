-- Shared request rate-limit counters. Survives across serverless instances.
-- Apply once on an existing project. Fresh installs get this from schema.sql.
-- Do not skip this on a live database that will serve the rate-limited app.

create table if not exists public.request_rate_limits (
  limit_key text primary key,
  window_started_at timestamptz not null,
  hit_count integer not null check (hit_count >= 0),
  updated_at timestamptz not null default now()
);

create index if not exists request_rate_limits_updated_at_idx
  on public.request_rate_limits (updated_at);

alter table public.request_rate_limits enable row level security;

revoke all on table public.request_rate_limits from anon, authenticated;
grant all on table public.request_rate_limits to service_role;

create or replace function public.check_request_rate_limit(
  p_key text,
  p_window_ms integer,
  p_max integer
)
returns table (ok boolean, retry_after_sec integer)
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_now timestamptz := clock_timestamp();
  v_key text := coalesce(nullif(trim(p_key), ''), 'unknown');
  v_row public.request_rate_limits%rowtype;
  v_window interval;
  v_retry integer;
begin
  if p_window_ms is null or p_window_ms < 1000 then
    raise exception 'p_window_ms must be at least 1000';
  end if;
  if p_max is null or p_max < 1 then
    raise exception 'p_max must be at least 1';
  end if;

  v_window := make_interval(secs => p_window_ms / 1000.0);

  insert into public.request_rate_limits (
    limit_key,
    window_started_at,
    hit_count,
    updated_at
  )
  values (v_key, v_now, 0, v_now)
  on conflict (limit_key) do nothing;

  select *
    into v_row
    from public.request_rate_limits
   where limit_key = v_key
     for update;

  if v_row.window_started_at <= v_now - v_window then
    update public.request_rate_limits
       set window_started_at = v_now,
           hit_count = 1,
           updated_at = v_now
     where limit_key = v_key;
    ok := true;
    retry_after_sec := 0;
    return next;
    return;
  end if;

  if v_row.hit_count >= p_max then
    v_retry := greatest(
      1,
      ceil(extract(epoch from (v_row.window_started_at + v_window - v_now)))
    );
    ok := false;
    retry_after_sec := v_retry;
    return next;
    return;
  end if;

  update public.request_rate_limits
     set hit_count = hit_count + 1,
         updated_at = v_now
   where limit_key = v_key;

  ok := true;
  retry_after_sec := 0;
  return next;
end;
$$;

revoke all on function public.check_request_rate_limit(text, integer, integer)
  from public, anon, authenticated;
grant execute on function public.check_request_rate_limit(text, integer, integer)
  to service_role;

comment on table public.request_rate_limits is
  'Shared counters for public and staff request rate limits.';

notify pgrst, 'reload schema';

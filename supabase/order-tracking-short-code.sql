alter table public.orders add column if not exists tracking_code text;
alter table public.orders add column if not exists tracking_url text;
alter table public.orders add column if not exists tracking_lat double precision;
alter table public.orders add column if not exists tracking_lng double precision;
alter table public.orders add column if not exists tracking_location text;
alter table public.orders add column if not exists tracking_updated_at timestamptz;
alter table public.orders add column if not exists tracking_simulation_enabled boolean not null default false;
alter table public.orders add column if not exists tracking_simulation_started_at timestamptz;
alter table public.orders add column if not exists shipped_at timestamptz;
alter table public.orders add column if not exists delivered_at timestamptz;

create or replace function public.lookup_order_id_by_short_code(p_code text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  normalized_code text := upper(regexp_replace(coalesce(p_code, ''), '[^A-F0-9]', '', 'g'));
  matched_id uuid;
  match_count integer;
begin
  if length(normalized_code) <> 8 then
    return null;
  end if;

  select count(*) into match_count
  from public.orders
  where upper(left(replace(id::text, '-', ''), 8)) = normalized_code;

  if match_count = 0 then
    return null;
  end if;

  if match_count > 1 then
    return null;
  end if;

  select id into matched_id
  from public.orders
  where upper(left(replace(id::text, '-', ''), 8)) = normalized_code
  limit 1;

  return matched_id;
end;
$$;

revoke all on function public.lookup_order_id_by_short_code(text) from public;
revoke all on function public.lookup_order_id_by_short_code(text) from anon;
revoke all on function public.lookup_order_id_by_short_code(text) from authenticated;
grant execute on function public.lookup_order_id_by_short_code(text) to service_role;

notify pgrst, 'reload schema';

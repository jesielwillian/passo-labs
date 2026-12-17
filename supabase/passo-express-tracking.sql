
alter table public.orders
  add column if not exists tracking_code text,
  add column if not exists tracking_url text,
  add column if not exists shipped_at timestamptz,
  add column if not exists delivered_at timestamptz,
  add column if not exists tracking_simulation_enabled boolean not null default false,
  add column if not exists tracking_simulation_started_at timestamptz;

create index if not exists orders_tracking_simulation_idx
  on public.orders (tracking_simulation_enabled, tracking_simulation_started_at)
  where tracking_simulation_enabled = true;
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
  if length(normalized_code) <> 8 then return null; end if;
  select count(*) into match_count from public.orders
  where upper(left(replace(id::text, '-', ''), 8)) = normalized_code;
  if match_count <> 1 then return null; end if;
  select id into matched_id from public.orders
  where upper(left(replace(id::text, '-', ''), 8)) = normalized_code limit 1;
  return matched_id;
end;
$$;

revoke all on function public.lookup_order_id_by_short_code(text) from public;
revoke all on function public.lookup_order_id_by_short_code(text) from anon;
revoke all on function public.lookup_order_id_by_short_code(text) from authenticated;
grant execute on function public.lookup_order_id_by_short_code(text) to service_role;

notify pgrst, 'reload schema';

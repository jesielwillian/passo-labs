create table if not exists public.delivery_drivers (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null,
  email text not null unique,
  phone text,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.orders
  add column if not exists tracking_code text,
  add column if not exists tracking_url text,
  add column if not exists shipped_at timestamptz,
  add column if not exists delivered_at timestamptz,
  add column if not exists tracking_lat double precision,
  add column if not exists tracking_lng double precision,
  add column if not exists tracking_location text,
  add column if not exists tracking_updated_at timestamptz,
  add column if not exists tracking_simulation_enabled boolean not null default false,
  add column if not exists tracking_simulation_started_at timestamptz,
  add column if not exists assigned_driver_id uuid references public.delivery_drivers(user_id) on delete set null,
  add column if not exists tracking_sharing_active boolean not null default false,
  add column if not exists tracking_accuracy double precision,
  add column if not exists tracking_heading double precision,
  add column if not exists tracking_speed double precision;

create index if not exists delivery_drivers_active_idx on public.delivery_drivers(active);
create index if not exists orders_assigned_driver_status_idx on public.orders(assigned_driver_id,status);
create index if not exists orders_tracking_updated_idx on public.orders(tracking_updated_at desc);
create or replace function public.lookup_order_id_by_short_code(p_code text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  normalized_code text := regexp_replace(upper(coalesce(p_code, '')), '[^A-F0-9]', '', 'g');
  matched_id uuid;
  match_count integer;
begin
  if length(normalized_code) <> 8 then
    return null;
  end if;

  select count(*) into match_count
  from public.orders
  where upper(left(replace(id::text, '-', ''), 8)) = normalized_code;

  if match_count <> 1 then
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

alter table public.delivery_drivers enable row level security;
drop policy if exists "admins manage delivery drivers" on public.delivery_drivers;
create policy "admins manage delivery drivers" on public.delivery_drivers for all to authenticated
  using (exists (select 1 from public.admin_users a where a.user_id = auth.uid()))
  with check (exists (select 1 from public.admin_users a where a.user_id = auth.uid()));
drop policy if exists "drivers read own profile" on public.delivery_drivers;
create policy "drivers read own profile" on public.delivery_drivers for select to authenticated using (user_id = auth.uid());
notify pgrst, 'reload schema';

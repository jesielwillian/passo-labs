alter table public.orders
  add column if not exists carrier_tracking_code text,
  add column if not exists shipping_provider text,
  add column if not exists shipping_service text,
  add column if not exists shipping_status text,
  add column if not exists shipping_label_url text,
  add column if not exists shipping_cost_cents integer,
  add column if not exists shipping_eta_days integer,
  add column if not exists shipping_quote jsonb,
  add column if not exists tracking_simulation_enabled boolean not null default false,
  add column if not exists tracking_simulation_started_at timestamptz;

alter table public.orders drop constraint if exists orders_shipping_provider_check;
alter table public.orders add constraint orders_shipping_provider_check
  check (shipping_provider is null or shipping_provider in ('own','manual','correios'));
alter table public.orders drop constraint if exists orders_shipping_status_check;
alter table public.orders add constraint orders_shipping_status_check
  check (shipping_status is null or shipping_status in ('pending','label_created','posted','in_transit','out_for_delivery','delivered','exception','returned'));

create index if not exists passo_shipping_simulation_queue_idx
  on public.orders (tracking_simulation_enabled, status, tracking_simulation_started_at)
  where tracking_simulation_enabled = true;
create index if not exists orders_shipping_status_idx
  on public.orders (shipping_provider, shipping_status, created_at desc);

create table if not exists public.passo_delivery_events (
  id bigint generated always as identity primary key,
  order_id uuid not null references public.orders(id) on delete cascade,
  event text not null,
  status text,
  description text not null,
  location text,
  source text not null default 'manual' check (source in ('manual','correios','own','system')),
  occurred_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);
create index if not exists passo_delivery_events_order_time_idx
  on public.passo_delivery_events(order_id, occurred_at desc);

alter table public.passo_delivery_events enable row level security;
revoke all on public.passo_delivery_events from anon, authenticated;
grant select, insert, update, delete on public.passo_delivery_events to service_role;
grant usage, select on sequence public.passo_delivery_events_id_seq to service_role;

comment on column public.orders.shipping_quote is 'Snapshot da cotação simulada validada no servidor; não representa tarifa oficial.';
comment on table public.passo_delivery_events is 'Eventos logísticos; eventos source=system da simulação são demonstrativos.';
notify pgrst, 'reload schema';

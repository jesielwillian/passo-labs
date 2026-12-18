-- PASSO: compatibilidade da tabela orders com o checkout atual
-- Execute no Supabase SQL Editor. Não apaga pedidos nem libera acesso público.

begin;

alter table public.orders
  add column if not exists client_request_id uuid,
  add column if not exists status_detail text,
  add column if not exists payment_method text,
  add column if not exists mp_order_id text,
  add column if not exists checkout_url text,
  add column if not exists payment_provider text,
  add column if not exists payment_reference text,
  add column if not exists discount_cents integer not null default 0,
  add column if not exists coupon_code text,
  add column if not exists shipping_provider text,
  add column if not exists shipping_service text,
  add column if not exists shipping_status text default 'pending',
  add column if not exists shipping_cost_cents integer not null default 0,
  add column if not exists shipping_eta_days integer,
  add column if not exists shipping_quote jsonb,
  add column if not exists tracking_simulation_enabled boolean not null default false,
  add column if not exists tracking_simulation_started_at timestamptz,
  add column if not exists processing_at timestamptz,
  add column if not exists tracking_code text,
  add column if not exists carrier_tracking_code text,
  add column if not exists tracking_url text,
  add column if not exists shipping_label_url text,
  add column if not exists shipped_at timestamptz,
  add column if not exists delivered_at timestamptz,
  add column if not exists tracking_lat double precision,
  add column if not exists tracking_lng double precision,
  add column if not exists tracking_location text,
  add column if not exists tracking_updated_at timestamptz,
  add column if not exists assigned_driver_id uuid,
  add column if not exists tracking_sharing_active boolean not null default false,
  add column if not exists tracking_accuracy double precision,
  add column if not exists tracking_heading double precision,
  add column if not exists tracking_speed double precision;

create unique index if not exists orders_client_request_id_uidx
  on public.orders(client_request_id) where client_request_id is not null;

alter table public.orders drop constraint if exists orders_status_check;
alter table public.orders add constraint orders_status_check
  check (status in ('pending','paid','processing','shipped','delivered','cancelled','approved','rejected','creating','error'));

commit;

-- Verificação pós-migração: deve retornar todas as colunas listadas.
select column_name
from information_schema.columns
where table_schema = 'public' and table_name = 'orders'
order by ordinal_position;

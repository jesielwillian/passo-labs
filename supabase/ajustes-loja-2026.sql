alter table public.orders add column if not exists discount_cents integer not null default 0 check (discount_cents >= 0);
alter table public.orders add column if not exists coupon_code text;
alter table public.orders add column if not exists archived_at timestamptz;
alter table public.orders add column if not exists deleted_at timestamptz;
create index if not exists orders_archived_at_idx on public.orders(archived_at);
create index if not exists orders_deleted_at_idx on public.orders(deleted_at);

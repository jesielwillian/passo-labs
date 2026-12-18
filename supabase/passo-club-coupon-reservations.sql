begin;

alter table public.customer_reward_coupons
  add column if not exists reserved_order_id uuid
    references public.orders(id) on delete set null,
  add column if not exists reserved_at timestamptz;

create index if not exists customer_reward_coupons_reserved_order_idx
  on public.customer_reward_coupons (reserved_order_id)
  where reserved_order_id is not null;

commit;

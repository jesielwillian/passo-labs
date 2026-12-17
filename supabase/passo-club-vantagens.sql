begin;

create table if not exists public.passo_rewards (
  id text primary key,
  title text not null,
  description text not null default '',
  points_cost integer not null check (points_cost > 0),
  coupon_type text not null check (coupon_type in ('percent', 'shipping')),
  coupon_value integer not null default 0 check (coupon_value >= 0),
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.customer_reward_coupons (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  reward_id text not null references public.passo_rewards(id),
  code text not null unique,
  coupon_type text not null check (coupon_type in ('percent', 'shipping')),
  coupon_value integer not null default 0,
  expires_at timestamptz not null default (now() + interval '90 days'),
  used_at timestamptz,
  order_id uuid references public.orders(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists customer_reward_coupons_user_idx
  on public.customer_reward_coupons(user_id, created_at desc);

insert into public.passo_rewards (id, title, description, points_cost, coupon_type, coupon_value, active)
values
  ('cupom-5', '5% OFF', 'Ganhe 5% de desconto em sua próxima compra.', 5, 'percent', 5, true),
  ('cupom-10', '10% OFF', 'Aproveite 10% de desconto em seu próximo pedido.', 10, 'percent', 10, true),
  ('frete-gratis', 'Frete grátis', 'Receba seu próximo pedido sem custo de entrega.', 15, 'shipping', 100, true)
on conflict (id) do update set
  title = excluded.title,
  description = excluded.description,
  points_cost = excluded.points_cost,
  coupon_type = excluded.coupon_type,
  coupon_value = excluded.coupon_value,
  active = excluded.active;

alter table public.passo_rewards enable row level security;
alter table public.customer_reward_coupons enable row level security;

create or replace function public.redeem_passo_reward(p_user_id uuid, p_reward_id text)
returns jsonb
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  v_reward public.passo_rewards%rowtype;
  v_balance integer;
  v_code text;
  v_coupon_id uuid;
begin
  perform 1 from auth.users where id = p_user_id for update;
  if not found then
    raise exception 'Conta inválida.';
  end if;

  select * into v_reward
  from public.passo_rewards
  where id = p_reward_id and active = true;
  if not found then
    raise exception 'Vantagem indisponível.';
  end if;

  select coalesce(sum(points), 0)::integer into v_balance
  from public.loyalty_ledger
  where user_id = p_user_id;

  if v_balance < v_reward.points_cost then
    raise exception 'Saldo insuficiente.';
  end if;

  insert into public.loyalty_ledger(user_id, points, description)
  values (p_user_id, -v_reward.points_cost, 'Resgate: ' || v_reward.title);

  v_code := 'PASSO' || upper(substr(md5(random()::text || clock_timestamp()::text || p_user_id::text), 1, 8));
  insert into public.customer_reward_coupons(user_id, reward_id, code, coupon_type, coupon_value)
  values (p_user_id, v_reward.id, v_code, v_reward.coupon_type, v_reward.coupon_value)
  returning id into v_coupon_id;

  return jsonb_build_object(
    'id', v_coupon_id,
    'code', v_code,
    'rewardTitle', v_reward.title,
    'pointsSpent', v_reward.points_cost,
    'expiresAt', now() + interval '90 days'
  );
end;
$$;

revoke all on function public.redeem_passo_reward(uuid, text) from public, anon, authenticated;
grant execute on function public.redeem_passo_reward(uuid, text) to service_role;

commit;

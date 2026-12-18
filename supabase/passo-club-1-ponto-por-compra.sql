-- PASSO CLUB: 1 ponto por unidade de produto em cada compra aprovada.
-- Corrige lançamentos existentes e cria lançamentos ausentes para pedidos aprovados.
-- Respeita a data inicial configurada em passo_club_config.

with order_quantities as (
  select
    o.id as order_id,
    lower(trim(o.customer_email)) as customer_email,
    coalesce(
      sum(
        case
          when coalesce(
            item.value->>'qty',
            item.value->>'quantity',
            item.value->>'quantidade',
            item.value->>'count',
            '1'
          ) ~ '^[0-9]+$'
          then greatest(1, coalesce(
            item.value->>'qty',
            item.value->>'quantity',
            item.value->>'quantidade',
            item.value->>'count',
            '1'
          )::integer)
          else 1
        end
      ),
      1
    )::integer as points,
    coalesce(o.order_number, left(o.id::text, 8)) as order_label
  from public.orders o
  left join lateral jsonb_array_elements(
    case when jsonb_typeof(o.items) = 'array' then o.items else '[]'::jsonb end
  ) as item(value) on true
  where o.status in ('approved', 'paid', 'shipped', 'delivered')
    and o.customer_email is not null
    and o.created_at >= coalesce(
      (select points_start_at from public.passo_club_config where id = 1),
      '-infinity'::timestamptz
    )
  group by o.id, o.customer_email, o.order_number
)
insert into public.loyalty_ledger (user_id, order_id, points, description)
select
  u.id,
  q.order_id,
  q.points,
  'Compra ' || upper(left(q.order_label, 8)) || ' · ' || q.points ||
    case when q.points = 1 then ' produto' else ' produtos' end
from order_quantities q
join auth.users u on lower(trim(u.email)) = q.customer_email
on conflict (order_id) do update
set
  user_id = excluded.user_id,
  points = excluded.points,
  description = excluded.description;

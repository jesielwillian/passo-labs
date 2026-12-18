-- PASSO CLUB: 1 ponto por unidade de produto em cada compra aprovada.
-- Recalcula também lançamentos já existentes para corrigir pedidos com vários itens.
update public.loyalty_ledger as ledger
set points = greatest(
  1,
  coalesce((
    select sum(
      case
        when coalesce(item->>'qty', item->>'quantity', item->>'quantidade', '1') ~ '^[0-9]+$'
          then greatest(1, coalesce(item->>'qty', item->>'quantity', item->>'quantidade', '1')::integer)
        else 1
      end
    )::integer
    from jsonb_array_elements(
      case
        when jsonb_typeof(orders.items) = 'array' then orders.items
        else '[]'::jsonb
      end
    ) as item
  ), 1)
)
from public.orders as orders
where ledger.order_id = orders.id
  and ledger.order_id is not null;

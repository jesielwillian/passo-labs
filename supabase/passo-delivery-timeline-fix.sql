-- PASSO DELIVERY: histórico automático e seguro de mudanças de status.
-- Execute no Supabase SQL Editor. Não concede acesso direto a anon/authenticated.
create or replace function public.passo_log_order_status_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  event_status text;
  event_description text;
begin
  if new.status is not distinct from old.status then
    return new;
  end if;

  event_status := new.status;
  event_description := case new.status
    when 'paid' then 'Pagamento aprovado.'
    when 'approved' then 'Pagamento aprovado.'
    when 'processing' then 'Pedido em preparação.'
    when 'shipped' then 'Pedido saiu para entrega.'
    when 'delivered' then 'Pedido entregue.'
    when 'cancelled' then 'Pedido cancelado.'
    when 'rejected' then 'Pagamento recusado.'
    else 'Status do pedido atualizado.'
  end;

  insert into public.passo_delivery_events
    (order_id, event, status, description, source, occurred_at)
  values
    (new.id, event_status, event_status, event_description, 'system',
     coalesce(new.updated_at, now()));

  return new;
end;
$$;

drop trigger if exists passo_orders_status_timeline on public.orders;
create trigger passo_orders_status_timeline
after update of status on public.orders
for each row execute function public.passo_log_order_status_change();

alter table public.passo_delivery_events enable row level security;
revoke all on public.passo_delivery_events from anon, authenticated;
grant select, insert, update, delete on public.passo_delivery_events to service_role;
grant usage, select on sequence public.passo_delivery_events_id_seq to service_role;

notify pgrst, 'reload schema';

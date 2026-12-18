-- PASSO DELIVERY: histórico automático seguro e suporte à última posição GPS.
-- Executar uma vez no Supabase SQL Editor. Não concede acesso a anon/authenticated.

alter table public.orders
  add column if not exists processing_at timestamptz;

create table if not exists public.passo_delivery_events (
  id bigint generated always as identity primary key,
  order_id uuid not null references public.orders(id) on delete cascade,
  event text not null,
  status text,
  description text not null,
  location text,
  source text not null default 'system'
    check (source in ('manual','correios','own','system')),
  occurred_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create index if not exists passo_delivery_events_order_time_idx
  on public.passo_delivery_events(order_id, occurred_at asc);

alter table public.passo_delivery_events enable row level security;
revoke all on public.passo_delivery_events from anon, authenticated;
grant select, insert, update, delete on public.passo_delivery_events to service_role;
grant usage, select on sequence public.passo_delivery_events_id_seq to service_role;

create or replace function public.passo_stamp_order_status_times()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if new.status = 'processing' and (tg_op = 'INSERT' or new.status is distinct from old.status) then
    new.processing_at := coalesce(new.processing_at, now());
  end if;
  if new.status = 'shipped' and (tg_op = 'INSERT' or new.status is distinct from old.status) then
    new.shipped_at := coalesce(new.shipped_at, now());
  end if;
  if new.status = 'delivered' and (tg_op = 'INSERT' or new.status is distinct from old.status) then
    new.delivered_at := coalesce(new.delivered_at, now());
    new.tracking_sharing_active := false;
  end if;
  return new;
end;
$$;

create or replace function public.passo_log_order_status_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  event_description text;
  event_time timestamptz := now();
begin
  if tg_op = 'INSERT' then
    event_description := 'Pedido recebido pela loja.';
    insert into public.passo_delivery_events(order_id,event,status,description,source,occurred_at)
    values (new.id,'created',new.status,event_description,'system',coalesce(new.created_at,event_time));
    return new;
  end if;

  if new.status is distinct from old.status then
    if new.status in ('paid','approved') then
      event_description := 'Pagamento aprovado.';
    elsif new.status = 'processing' then
      event_description := 'Pedido em preparação.';
    elsif new.status = 'shipped' then
      event_description := 'Pedido saiu para entrega.';
    elsif new.status = 'delivered' then
      event_description := 'Pedido entregue.';
    elsif new.status = 'cancelled' then
      event_description := 'Pedido cancelado.';
    elsif new.status = 'rejected' then
      event_description := 'Pagamento recusado.';
    else
      event_description := 'Status do pedido atualizado para ' || new.status || '.';
    end if;

    insert into public.passo_delivery_events(order_id,event,status,description,source,occurred_at)
    values (new.id,new.status,new.status,event_description,'system',event_time);
  end if;
  return new;
end;
$$;

-- Trigger executa como função proprietária (SECURITY DEFINER), não abre RLS da tabela.
drop trigger if exists passo_order_status_stamp on public.orders;
create trigger passo_order_status_stamp
  before insert or update of status on public.orders
  for each row execute function public.passo_stamp_order_status_times();

drop trigger if exists passo_order_status_history on public.orders;
create trigger passo_order_status_history
  after insert or update of status on public.orders
  for each row execute function public.passo_log_order_status_change();

-- Eventos antigos continuam intactos; não se apagam coordenadas GPS.
notify pgrst, 'reload schema';

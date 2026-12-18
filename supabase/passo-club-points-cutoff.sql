-- PASSO CLUB: configura o marco inicial da nova contagem de pontos.
-- Execute este arquivo ANTES de publicar a versão atualizada do server.js.
-- Ele não apaga pedidos, clientes, pagamentos nem o extrato existente.

begin;

create table if not exists public.passo_club_config (
  id smallint primary key default 1 check (id = 1),
  points_start_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

insert into public.passo_club_config (id, points_start_at, updated_at)
values (1, now(), now())
on conflict (id) do nothing;

alter table public.passo_club_config enable row level security;
revoke all on table public.passo_club_config from public, anon, authenticated;
grant select on table public.passo_club_config to service_role;

commit;

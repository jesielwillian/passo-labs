-- PASSO CLUB: zera a pontuação de TODOS os clientes com segurança.
-- Execute SOMENTE DEPOIS de publicar a versão atualizada do server.js.
-- Faz backup do extrato, apaga somente loyalty_ledger e atualiza o marco
-- para impedir que compras anteriores voltem a gerar pontos.
-- Pedidos, pagamentos, usuários, endereços, favoritos e cupons não são apagados.

begin;

create table if not exists public.loyalty_ledger_reset_backup as
select ledger.*, now()::timestamptz as archived_at
from public.loyalty_ledger as ledger
with no data;

do $$
declare
  v_reset_at timestamptz := clock_timestamp();
begin
  if not exists (select 1 from public.passo_club_config where id = 1) then
    raise exception 'Configuração do PASSO CLUB ausente. Execute primeiro passo-club-points-cutoff.sql.';
  end if;

  insert into public.loyalty_ledger_reset_backup
  select ledger.*, v_reset_at
  from public.loyalty_ledger as ledger;

  delete from public.loyalty_ledger;

  update public.passo_club_config
  set points_start_at = v_reset_at,
      updated_at = v_reset_at
  where id = 1;
end;
$$;

commit;

-- Conferência: deve retornar 0 registros e saldo total 0.
select count(*) as lancamentos_ativos,
       coalesce(sum(points), 0) as pontos_ativos
from public.loyalty_ledger;

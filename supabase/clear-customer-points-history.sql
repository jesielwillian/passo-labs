create or replace function public.clear_customer_points_history(p_user_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_balance integer;
  v_deleted integer;
  v_remaining integer;
begin
  if auth.role() <> 'service_role' then
    raise exception 'Acesso não autorizado.';
  end if;
  perform 1 from auth.users where id = p_user_id for update;
  if not found then raise exception 'Conta inválida.'; end if;

  select coalesce(sum(points), 0)::integer into v_balance
  from public.loyalty_ledger where user_id = p_user_id;

  delete from public.loyalty_ledger where user_id = p_user_id;
  get diagnostics v_deleted = row_count;

  if v_balance <> 0 then
    insert into public.loyalty_ledger(user_id, points, description)
    values (p_user_id, v_balance, 'Saldo preservado após limpeza do extrato');
    v_remaining := 1;
  else
    v_remaining := 0;
  end if;

  return jsonb_build_object(
    'ok', true,
    'deleted_count', v_deleted,
    'remaining_count', v_remaining,
    'balance', v_balance
  );
end;
$$;

revoke all on function public.clear_customer_points_history(uuid) from public, anon, authenticated;
grant execute on function public.clear_customer_points_history(uuid) to service_role;
create or replace function public.clear_customer_rewards_history(p_user_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_balance integer;
  v_deleted_points integer;
  v_deleted_coupons integer;
  v_remaining integer;
begin
  if auth.role() <> 'service_role' then
    raise exception 'Acesso não autorizado.';
  end if;

  perform 1 from auth.users where id = p_user_id for update;
  if not found then raise exception 'Conta inválida.'; end if;

  select coalesce(sum(points), 0)::integer into v_balance
  from public.loyalty_ledger where user_id = p_user_id;

  delete from public.customer_reward_coupons where user_id = p_user_id;
  get diagnostics v_deleted_coupons = row_count;

  delete from public.loyalty_ledger where user_id = p_user_id;
  get diagnostics v_deleted_points = row_count;

  if v_balance <> 0 then
    insert into public.loyalty_ledger(user_id, points, description)
    values (p_user_id, v_balance, 'Saldo preservado após limpeza do histórico');
    v_remaining := 1;
  else
    v_remaining := 0;
  end if;

  return jsonb_build_object(
    'ok', true,
    'deleted_coupons', v_deleted_coupons,
    'deleted_points_entries', v_deleted_points,
    'remaining_points_history', v_remaining,
    'balance', v_balance
  );
end;
$$;

revoke all on function public.clear_customer_rewards_history(uuid) from public, anon, authenticated;
grant execute on function public.clear_customer_rewards_history(uuid) to service_role;

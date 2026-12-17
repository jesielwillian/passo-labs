
update public.loyalty_ledger
set points = 1
where order_id is not null
  and points > 0;

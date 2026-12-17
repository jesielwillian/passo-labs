alter table public.contact_messages enable row level security;
drop policy if exists "Admins can delete contact messages" on public.contact_messages;
create policy "Admins can delete contact messages"
  on public.contact_messages for delete to authenticated
  using (exists (select 1 from public.admin_users a where a.user_id = auth.uid()));

-- Notificações push: guarda a inscrição de cada aparelho.
-- A Edge Function notify-transaction lê esta tabela com a service_role.

create table if not exists push_subscriptions (
  endpoint text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  household_id uuid not null references households(id) on delete cascade,
  p256dh text not null,
  auth text not null,
  created_at timestamptz not null default now()
);

create index if not exists push_subscriptions_household_idx on push_subscriptions (household_id);

alter table push_subscriptions enable row level security;

drop policy if exists push_subscriptions_own on push_subscriptions;
create policy push_subscriptions_own on push_subscriptions
  for all using (user_id = auth.uid())
  with check (user_id = auth.uid() and household_id = my_household_id());

-- Um aparelho pode trocar de usuário: remove o endpoint antigo e registra para quem está logado.
create or replace function save_push_subscription(p_endpoint text, p_p256dh text, p_auth text)
returns void
language plpgsql security definer
set search_path = public
as $$
declare v_household uuid := my_household_id();
begin
  if auth.uid() is null or v_household is null then raise exception 'Não autenticado'; end if;
  delete from push_subscriptions where endpoint = p_endpoint;
  insert into push_subscriptions (endpoint, user_id, household_id, p256dh, auth)
    values (p_endpoint, auth.uid(), v_household, p_p256dh, p_auth);
end;
$$;

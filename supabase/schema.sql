-- Cofrinho em Dia: rode este arquivo inteiro no editor SQL do Supabase.

create extension if not exists pgcrypto;

create table households (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  invite_code text unique not null default substr(md5(random()::text), 1, 8),
  created_at timestamptz not null default now()
);

create table members (
  user_id uuid primary key references auth.users(id) on delete cascade,
  household_id uuid not null references households(id) on delete cascade,
  display_name text not null,
  created_at timestamptz not null default now()
);

create table categories (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references households(id) on delete cascade,
  name text not null,
  kind text not null check (kind in ('income', 'expense')),
  color text,
  unique (household_id, name, kind)
);

create table recurring_rules (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references households(id) on delete cascade,
  category_id uuid references categories(id),
  description text not null,
  amount numeric(12,2) not null check (amount > 0),
  kind text not null check (kind in ('income', 'expense')),
  day_of_month int not null check (day_of_month between 1 and 31),
  start_date date not null,
  end_date date,
  active boolean not null default true,
  is_business boolean not null default false,
  created_by uuid references auth.users(id)
);

create table envelopes (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references households(id) on delete cascade,
  name text not null,
  limit_amount numeric(12,2) not null check (limit_amount > 0),
  start_date date not null,
  end_date date not null check (end_date >= start_date),
  color text,
  archived boolean not null default false,
  -- 'spending': limite de gasto; 'saving': meta de valor a guardar (limit_amount é a meta).
  kind text not null default 'spending' check (kind in ('spending', 'saving')),
  created_at timestamptz not null default now(),
  unique (household_id, id)
);

create table transactions (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references households(id) on delete cascade,
  category_id uuid references categories(id),
  envelope_id uuid,
  recurring_rule_id uuid references recurring_rules(id) on delete set null,
  kind text not null check (kind in ('income', 'expense')),
  description text not null,
  amount numeric(12,2) not null check (amount > 0),
  date date not null,
  is_business boolean not null default false,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  unique (recurring_rule_id, date),
  -- Só aponta para caixinha do mesmo household; apagar a caixinha mantém o lançamento.
  constraint transactions_envelope_fk foreign key (household_id, envelope_id)
    references envelopes (household_id, id) on delete set null (envelope_id)
);

create index on transactions (household_id, date desc);
create index transactions_envelope_idx on transactions (envelope_id) where envelope_id is not null;

-- Segurança (RLS)

create or replace function my_household_id()
returns uuid
language sql stable security definer
set search_path = public
as $$
  select household_id from members where user_id = auth.uid()
$$;

alter table households enable row level security;
alter table members enable row level security;
alter table categories enable row level security;
alter table recurring_rules enable row level security;
alter table transactions enable row level security;
alter table envelopes enable row level security;

create policy envelopes_all on envelopes
  for all using (household_id = my_household_id())
  with check (household_id = my_household_id());

create policy households_select on households
  for select using (id = my_household_id());

create policy members_select on members
  for select using (household_id = my_household_id());

create policy categories_all on categories
  for all using (household_id = my_household_id())
  with check (household_id = my_household_id());

create policy recurring_rules_all on recurring_rules
  for all using (household_id = my_household_id())
  with check (household_id = my_household_id());

create policy transactions_all on transactions
  for all using (household_id = my_household_id())
  with check (household_id = my_household_id());

-- Criar financeiro e entrar com código de convite

create or replace function create_household(p_name text, p_display_name text)
returns uuid
language plpgsql security definer
set search_path = public
as $$
declare v_id uuid;
begin
  if auth.uid() is null then raise exception 'Não autenticado'; end if;
  if exists (select 1 from members where user_id = auth.uid()) then
    raise exception 'Você já pertence a um financeiro';
  end if;
  insert into households (name) values (p_name) returning id into v_id;
  insert into members (user_id, household_id, display_name)
    values (auth.uid(), v_id, p_display_name);
  return v_id;
end;
$$;

create or replace function join_household(p_code text, p_display_name text)
returns uuid
language plpgsql security definer
set search_path = public
as $$
declare v_id uuid;
begin
  if auth.uid() is null then raise exception 'Não autenticado'; end if;
  if exists (select 1 from members where user_id = auth.uid()) then
    raise exception 'Você já pertence a um financeiro';
  end if;
  select id into v_id from households where invite_code = trim(p_code);
  if v_id is null then raise exception 'Código inválido'; end if;
  if (select count(*) from members where household_id = v_id) >= 2 then
    raise exception 'Este financeiro já tem 2 membros';
  end if;
  insert into members (user_id, household_id, display_name)
    values (auth.uid(), v_id, p_display_name);
  return v_id;
end;
$$;

-- Geração idempotente das contas fixas do mês

create or replace function generate_recurring(p_month date)
returns int
language plpgsql security definer
set search_path = public
as $$
declare
  v_first date := date_trunc('month', p_month)::date;
  v_last date := (date_trunc('month', p_month) + interval '1 month' - interval '1 day')::date;
  v_count int;
begin
  insert into transactions
    (household_id, category_id, recurring_rule_id, kind, description, amount, date, created_by, is_business)
  select r.household_id, r.category_id, r.id, r.kind, r.description, r.amount, d.due, r.created_by, r.is_business
  from recurring_rules r
  cross join lateral (
    select v_first + (least(r.day_of_month, extract(day from v_last)::int) - 1) as due
  ) d
  where r.household_id = my_household_id()
    and r.active
    and d.due >= r.start_date
    and (r.end_date is null or d.due <= r.end_date)
  on conflict (recurring_rule_id, date) do nothing;
  get diagnostics v_count = row_count;
  return v_count;
end;
$$;

-- Tempo real

alter publication supabase_realtime add table transactions;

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

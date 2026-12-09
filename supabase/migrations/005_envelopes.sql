-- Caixinhas: etiqueta de despesas com limite e período. Não é uma conta separada:
-- o gasto continua nos saldos e relatórios; a caixinha só agrupa lançamentos.
-- Requer Postgres 15+ (on delete set null com lista de colunas).

create table if not exists envelopes (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references households(id) on delete cascade,
  name text not null,
  limit_amount numeric(12,2) not null check (limit_amount > 0),
  start_date date not null,
  end_date date not null check (end_date >= start_date),
  color text,
  archived boolean not null default false,
  created_at timestamptz not null default now(),
  unique (household_id, id)
);

alter table transactions add column if not exists envelope_id uuid;

-- A FK composta impede que um lançamento aponte para caixinha de outro household
-- e, com set null só em envelope_id, apagar a caixinha não toca em household_id.
alter table transactions drop constraint if exists transactions_envelope_fk;
alter table transactions add constraint transactions_envelope_fk
  foreign key (household_id, envelope_id) references envelopes (household_id, id)
  on delete set null (envelope_id);

create index if not exists transactions_envelope_idx on transactions (envelope_id) where envelope_id is not null;

alter table envelopes enable row level security;

drop policy if exists envelopes_all on envelopes;
create policy envelopes_all on envelopes
  for all using (household_id = my_household_id())
  with check (household_id = my_household_id());

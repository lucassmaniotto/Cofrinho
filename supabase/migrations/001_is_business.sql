-- Marca lançamentos e contas fixas relacionados ao CNPJ. Rode no editor SQL do Supabase
-- se o banco já foi criado antes desta mudança.

alter table transactions add column if not exists is_business boolean not null default false;
alter table recurring_rules add column if not exists is_business boolean not null default false;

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

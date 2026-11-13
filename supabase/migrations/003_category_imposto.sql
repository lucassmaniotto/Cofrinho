-- Adiciona a categoria de despesa Imposto aos financeiros já existentes.
-- Idempotente: não duplica se a categoria já existir.

insert into categories (household_id, name, kind, color)
select h.id, 'Imposto', 'expense', '#b91c1c'
from households h
on conflict (household_id, name, kind) do nothing;

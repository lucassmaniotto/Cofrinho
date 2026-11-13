-- Adiciona as categorias Beleza e Espiritualidade aos financeiros já existentes.
-- Idempotente: não duplica se a categoria já existir.

insert into categories (household_id, name, kind, color)
select h.id, c.name, 'expense', c.color
from households h
cross join (values ('Beleza', '#ec4899'), ('Espiritualidade', '#8b5cf6')) as c(name, color)
on conflict (household_id, name, kind) do nothing;

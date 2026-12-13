-- Caixinhas de economia: além do limite de gasto ('spending'), a caixinha pode ser uma meta
-- de valor a guardar até um prazo ('saving'). Nesse caso limit_amount é o valor da meta e o
-- progresso é o saldo contínuo, limitado à meta (calculado no app).

alter table envelopes add column if not exists kind text not null default 'spending';
alter table envelopes drop constraint if exists envelopes_kind_check;
alter table envelopes add constraint envelopes_kind_check check (kind in ('spending', 'saving'));

-- Versão anterior desta migration criava uma tabela de aportes que não é mais usada.
drop table if exists envelope_deposits;

# Cofrinho em Dia (PWA) V1.0.0: Documento de Implementação

## Visão geral

O Cofrinho em Dia será um PWA em React, instalado no iPhone, no Android e no PC, onde duas pessoas lançam e consultam o mesmo financeiro em tempo real, sem pagar a conta de desenvolvedor da Apple.

**O que o app precisa fazer**

- Lançar contas fixas, que se repetem todo mês.
- Lançar contas variáveis, de forma manual.
- Lançar entradas (salário e outros recebimentos).
- Mostrar tudo isso de forma fácil e rápida: saldo do mês e lista de lançamentos.
- Gerar relatório de gastos por categoria, para ver onde mais se gasta.
- Compartilhar os dados: o que um lança, o outro vê na hora.

**Por que PWA**

Um PWA é um site que se instala na tela inicial e se comporta como um app. Um único código em React atende os três dispositivos, não exige App Store nem Play Store e não tem custo de publicação. Para um app de finanças usado por duas pessoas, telas, formulários, listas e gráficos funcionam bem nesse formato.

**Escopo**

Um único "financeiro compartilhado" (household) com dois usuários. Não há multiusuário em escala, planos ou cobrança, o que simplifica o modelo de dados e a segurança.

## Stack e arquitetura

O app é um front React que fala direto com o Supabase, que cuida de login, banco de dados e sincronização em tempo real; não existe servidor próprio para manter.

Os aparelhos baixam o app da hospedagem e conversam direto com o Supabase, que isola os dados do casal (RLS) e avisa o outro celular a cada lançamento.

| Camada | Tecnologia | Função |
| --- | --- | --- |
| Front | React + TypeScript + Vite | Telas e lógica do app |
| Visual | Tailwind CSS | Estilo, layout para celular |
| PWA | vite-plugin-pwa | Manifest, service worker, instalação |
| Gráficos | Recharts | Relatório por categoria |
| Dados no front | TanStack Query | Cache e atualização das listas |
| Rotas | React Router | Navegação entre telas |
| Backend | Supabase | Login, Postgres, Row Level Security, Realtime |
| Hospedagem | Vercel | Serve os arquivos estáticos do app |

Não guardar dados só no aparelho (localStorage, IndexedDB): eles não sincronizam entre os dois celulares, e o Safari pode limpá-los. A fonte da verdade é sempre o Supabase.

## Modelo de dados

Cinco tabelas cobrem o núcleo: o financeiro compartilhado (households), seus membros, as categorias, as regras de contas fixas e os lançamentos. As caixinhas (`envelopes`) são descritas em [Funcionalidades em detalhe](#funcionalidades-em-detalhe). Rode o SQL abaixo no editor SQL do Supabase.

```sql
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
  created_by uuid references auth.users(id)
);

create table transactions (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references households(id) on delete cascade,
  category_id uuid references categories(id),
  recurring_rule_id uuid references recurring_rules(id) on delete set null,
  kind text not null check (kind in ('income', 'expense')),
  description text not null,
  amount numeric(12,2) not null check (amount > 0),
  date date not null,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  unique (recurring_rule_id, date)
);

create index on transactions (household_id, date desc);
```

**Decisões de modelagem**

- Valores em `numeric(12,2)`, nunca `float`, para não acumular erro de arredondamento.
- O valor é sempre positivo; quem diz se é entrada ou despesa é a coluna `kind`.
- Toda linha leva `household_id`, e é isso que permite isolar os dados do casal na segurança.
- `recurring_rule_id` liga um lançamento à conta fixa que o gerou. A restrição `unique (recurring_rule_id, date)` impede gerar a mesma conta duas vezes no mesmo mês.
- Lançamentos gerados são cópias: editar o valor da conta de luz de um mês específico não altera a regra nem os outros meses.
- `created_by` registra quem lançou, útil para mostrar "lançado por" na lista.

## Segurança e compartilhamento

O compartilhamento funciona porque cada usuário pertence a um household e o banco só entrega as linhas desse household (Row Level Security, RLS). Sem isso, qualquer pessoa com a chave pública do app poderia ler os dados.

**1. Função auxiliar e políticas de acesso**

```sql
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
```

**2. Criar o household e convidar a esposa**

Quem acabou de criar a conta ainda não é membro de nada, então a RLS bloquearia o insert. Por isso essas duas ações são funções com `security definer`. A segunda limita o household a 2 membros, de modo que o código de convite não serve para mais ninguém depois que sua esposa entrar.

```sql
create or replace function create_household(p_name text, p_display_name text)
returns uuid
language plpgsql security definer
set search_path = public
as $$
declare v_id uuid;
begin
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
  select id into v_id from households where invite_code = p_code;
  if v_id is null then raise exception 'Código inválido'; end if;
  if (select count(*) from members where household_id = v_id) >= 2 then
    raise exception 'Este financeiro já tem 2 membros';
  end if;
  insert into members (user_id, household_id, display_name)
    values (auth.uid(), v_id, p_display_name);
  return v_id;
end;
$$;
```

O fluxo no app: você cria sua conta e chama `create_household`; a tela de configurações mostra o `invite_code`; sua esposa cria a conta dela e informa o código, que chama `join_household`.

**3. Tempo real**

Para que o lançamento de um apareça na tela do outro sem recarregar, habilite o Realtime na tabela e assine as mudanças no front. A RLS também vale para o Realtime: cada um só recebe eventos do próprio household.

```sql
alter publication supabase_realtime add table transactions;
```

```ts
supabase
  .channel('transactions-changes')
  .on('postgres_changes',
    { event: '*', schema: 'public', table: 'transactions' },
    () => queryClient.invalidateQueries({ queryKey: ['transactions'] }))
  .subscribe()
```

**Cuidados**

- O front usa somente a chave `anon` do Supabase. A chave `service_role` nunca vai para o código do app.
- Depois que vocês dois criarem conta, desative novos cadastros em Authentication, no painel do Supabase.
- Teste a RLS: com uma terceira conta de teste, confirme que ela não enxerga nenhum lançamento.

## Estrutura do projeto

São dez telas, uma barra de navegação fixa embaixo (Início, Lançar, Fixas, Relatórios) e uma pasta de hooks que concentra toda a conversa com o Supabase.

**Criar o projeto**

```bash
npm create vite@latest cofrinho -- --template react-ts
cd cofrinho
npm install @supabase/supabase-js @tanstack/react-query react-router-dom recharts
npm install -D tailwindcss @tailwindcss/vite vite-plugin-pwa
```

**Pastas**

```text
src/
  lib/
    supabase.ts            cliente Supabase
    format.ts              moeda (BRL) e datas
    envelopes.ts           progresso das caixinhas (gasto e meta de economia)
  hooks/
    useAuth.ts             sessão e login
    useTransactions.ts     consulta por mês, edição parcial + realtime
    useCategories.ts
    useRecurringRules.ts
    useEnvelopes.ts        caixinhas, gasto por caixinha e saldo atual
  pages/
    Login.tsx
    Setup.tsx              criar household ou entrar com código
    Home.tsx               saldo do mês + lista ou planilha de lançamentos
    NewTransaction.tsx     entrada ou despesa variável
    Recurring.tsx          contas fixas
    Envelopes.tsx          lista de caixinhas (gasto e meta)
    EnvelopeForm.tsx       criar e editar caixinha
    EnvelopeDetail.tsx     detalhe de uma caixinha
    Reports.tsx            relatório por categoria
    Settings.tsx           código de convite e categorias
  components/
    BottomNav.tsx
    MonthPicker.tsx
    TransactionList.tsx
    SpreadsheetView.tsx    tabela editável do mês (telas largas)
    TransactionForm.tsx
    CategoryChart.tsx
    EnvelopeProgress.tsx   barra e resumo da caixinha de gasto
    SavingProgress.tsx     barra e resumo da meta de economia
    ActiveEnvelopes.tsx    caixinhas ativas na tela inicial
  App.tsx                  rotas + guarda de login
  main.tsx
.env                       variáveis do Supabase
vite.config.ts             plugins: react, tailwind, PWA
```

**Cliente Supabase e variáveis**

```ts
// src/lib/supabase.ts
import { createClient } from '@supabase/supabase-js'

export const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_ANON_KEY
)
```

```text
# .env  (não vai para o Git)
VITE_SUPABASE_URL=https://SEU-PROJETO.supabase.co
VITE_SUPABASE_ANON_KEY=sua-chave-anon
```

Adicione `.env` ao `.gitignore`. Na hospedagem, as mesmas duas variáveis são cadastradas no painel do serviço.

## Funcionalidades em detalhe

Todas as telas leem e gravam na mesma tabela `transactions`; a diferença entre entrada, despesa variável e conta fixa está só em `kind` e em `recurring_rule_id`.

**Entradas e despesas variáveis**

Um único formulário, com seletor Entrada/Despesa, valor, categoria, data (hoje por padrão) e descrição. Para lançar rápido no celular, o campo de valor abre já focado, com teclado numérico (`inputMode="decimal"`), e a categoria mais usada vem pré-selecionada. O `household_id` vem do membro logado e `created_by` do usuário atual.

**Contas fixas**

Você cadastra a regra uma vez (descrição, valor, dia do mês, categoria, início e fim opcional). Todo mês, uma função do banco cria o lançamento correspondente. Ela é idempotente: chamar duas vezes no mesmo mês não duplica nada, graças ao `unique (recurring_rule_id, date)`. Meses com menos dias (dia 31 em fevereiro) usam o último dia do mês.

```sql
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
    (household_id, category_id, recurring_rule_id, kind, description, amount, date, created_by)
  select r.household_id, r.category_id, r.id, r.kind, r.description, r.amount, d.due, r.created_by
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
```

No app, ao abrir a tela inicial, chame a função para o mês atual antes de listar:

```ts
await supabase.rpc('generate_recurring', { p_month: firstDayOfCurrentMonth })
```

Regras de edição:

- Conta de valor variável (luz, água): edite o lançamento do mês, não a regra. Os outros meses não mudam.
- Mudar o valor da regra afeta só os meses ainda não gerados; o mês atual, se já gerado, se corrige editando o lançamento.
- Para encerrar uma conta fixa, preencha `end_date` ou desative a regra (`active = false`). Lançamentos antigos permanecem.
- A geração roda só para o mês atual, para não criar lançamentos retroativos sem querer.

**Tela inicial**

- Seletor de mês no topo (anterior e próximo).
- Três cartões: Entradas, Despesas e Saldo (entradas menos despesas), calculados no front a partir da lista do mês.
- Lista de lançamentos agrupada por dia, com valor colorido (verde para entrada, vermelho para despesa), categoria e quem lançou.
- Filtros por tipo e categoria; toque no item para editar ou apagar.
- Botão de lançar sempre visível na barra inferior.

Consulta do mês, já trazendo a categoria:

```ts
const { data } = await supabase
  .from('transactions')
  .select('*, categories(name, color)')
  .gte('date', firstDay)
  .lte('date', lastDay)
  .order('date', { ascending: false })
```

**Modo planilha**

Em telas largas (a partir de 1024px), um alternador **Lista / Planilha** acima dos lançamentos troca a lista por [SpreadsheetView.tsx](../src/components/SpreadsheetView.tsx), uma tabela editável com os mesmos lançamentos e filtros do mês. A escolha fica salva no `localStorage` (`cofrinho:home-view`). Em telas estreitas o alternador não aparece e a lista é sempre usada. Não exige mudança no banco nem nas políticas de RLS, porque grava na mesma tabela `transactions`.

- **Colunas:** data, tipo, descrição, categoria, caixinha, valor, CNPJ, quem lançou (somente leitura) e apagar. Descrição ocupa o espaço que sobra e as demais têm largura fixa (`colgroup`).
- **Edição:** texto, data e valor são gravados ao sair da célula; tipo, categoria, caixinha e CNPJ, ao escolher. Enter desce para a mesma coluna da linha de baixo e Esc descarta a edição. Valor zerado ou inválido, descrição vazia e data inválida são recusados com um aviso, e a célula volta ao valor anterior.
- **Atualização parcial:** cada célula envia só o campo alterado (`useUpdateTransaction`), para que duas edições seguidas na mesma linha não sobrescrevam uma à outra com dados antigos.
- **Realtime:** enquanto uma célula está em edição, a recarga disparada por uma mudança do outro membro não sobrescreve o que está sendo digitado.
- **Regras de consistência:** trocar o tipo zera a categoria (as categorias são por tipo) e, ao virar entrada, também a caixinha, que só vale para despesa.
- **Novo lançamento:** a linha do topo usa o mesmo `useSaveTransaction` do formulário, com categoria mais usada e caixinha pela data pré-selecionadas, e Enter em qualquer campo lança. Por isso o aviso ao outro membro continua sendo enviado.
- **Rodapé:** quantidade de lançamentos e totais de entradas, despesas e saldo das linhas filtradas.
- **Limite:** se a data de um lançamento for editada para outro mês, a linha sai da planilha, pois a lista é do mês selecionado.

**Caixinhas**

Uma caixinha é uma etiqueta com valor e período, na tabela `envelopes`. Não é uma conta separada: o dinheiro continua nos saldos e relatórios normais. A coluna `kind` define o tipo, e `limit_amount` guarda o limite ou a meta, conforme o tipo. As telas ficam em [Envelopes.tsx](../src/pages/Envelopes.tsx), [EnvelopeForm.tsx](../src/pages/EnvelopeForm.tsx) e [EnvelopeDetail.tsx](../src/pages/EnvelopeDetail.tsx), e os cálculos em [envelopes.ts](../src/lib/envelopes.ts).

```sql
create table envelopes (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references households(id) on delete cascade,
  name text not null,
  limit_amount numeric(12,2) not null check (limit_amount > 0),
  start_date date not null,
  end_date date not null check (end_date >= start_date),
  color text,
  archived boolean not null default false,
  kind text not null default 'spending' check (kind in ('spending', 'saving')),
  created_at timestamptz not null default now(),
  unique (household_id, id)
);
```

- **Controlar um gasto (`spending`)**: `limit_amount` é quanto se pode gastar. As despesas ligam-se à caixinha por `transactions.envelope_id` (a chave composta impede apontar para caixinha de outro household). O progresso é gasto ÷ limite, com aviso em 80% e 100% e o valor restante por dia (`envelopeProgress`). Nada é bloqueado, e a tela de detalhe agrupa o gasto por categoria e por pessoa. A caixinha de gasto ativa na data é pré-selecionada ao lançar, se for a única.
- **Juntar dinheiro (`saving`)**: `limit_amount` é a meta e `end_date` é o prazo. O valor guardado não é gravado: é o **saldo contínuo até o mês atual** (o mesmo da tela inicial), limitado entre 0 e a meta (`savingProgress`). Por isso muda sozinho com os lançamentos, e várias metas contam o mesmo saldo.
- **Ritmo e estimativa**: o ritmo ideal é linear do início ao prazo e só conta os dias já concluídos, então no primeiro dia o esperado é zero. A diferença entre o esperado e o guardado vira o aviso "Atrasado em R$ X". O app sugere quanto guardar por dia, por semana e por mês para fechar a meta e, no formulário, mostra essa estimativa ao vivo enquanto se digita valor e datas.
- **Regras de consistência**: metas não aparecem nos seletores de caixinha de lançamentos e da planilha, e o tipo não pode ser mudado depois de criada a caixinha.
- **Notificações**: a Edge Function `notify-transaction` avisa os dois membros quando um lançamento cruza 80% ou 100% do limite de uma caixinha de gasto e, para metas ativas (não arquivadas e dentro do período), quando um lançamento de qualquer tipo faz o saldo contínuo cruzar 80% ou 100% da meta. O alerta é por marco, só no sentido de subida, e as contas fixas automáticas não disparam nada.

**Relatório de gastos**

Mostra onde mais se gasta no período escolhido (mês, 3 meses ou ano): gráfico de barras horizontais ou pizza por categoria, e abaixo uma lista ordenada do maior para o menor, com valor e percentual do total. Um comparativo com o mês anterior deixa claro o que subiu. Os dados são pequenos (centenas de linhas por mês), então a soma por categoria é feita no front:

```ts
const byCategory = Object.values(
  expenses.reduce((acc, t) => {
    const key = t.category_id ?? 'sem-categoria'
    acc[key] ??= { name: t.categories?.name ?? 'Sem categoria', total: 0 }
    acc[key].total += Number(t.amount)
    return acc
  }, {} as Record<string, { name: string; total: number }>)
).sort((a, b) => b.total - a.total)
```

**Categorias iniciais**

Crie algumas no primeiro acesso para o app já nascer utilizável: Moradia, Mercado, Transporte, Saúde, Lazer, Educação, Contas (luz, água, internet) e Outros, para despesas; Salário e Outras entradas, para entradas. Elas ficam editáveis na tela de configurações.

## Configuração do PWA

O que transforma o site em app instalável são três coisas: um manifest, ícones nos tamanhos certos e HTTPS. O `vite-plugin-pwa` gera o manifest e o service worker a partir de um único bloco no `vite.config.ts`.

```ts
// vite.config.ts
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['apple-touch-icon.png'],
      manifest: {
        name: 'Cofrinho em Dia',
        short_name: 'Cofrinho',
        description: 'Controle financeiro compartilhado',
        lang: 'pt-BR',
        start_url: '/',
        display: 'standalone',
        background_color: '#ffffff',
        theme_color: '#0f766e',
        icons: [
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }
        ]
      }
    })
  ]
})
```

O nome completo é Cofrinho em Dia; no manifest, o `short_name` fica só "Cofrinho" para caber sob o ícone na tela inicial.

No `index.html`, as tags que o iPhone usa (ele não lê tudo do manifest):

```html
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
<meta name="theme-color" content="#0f766e" />
<link rel="apple-touch-icon" href="/apple-touch-icon.png" />
<meta name="apple-mobile-web-app-capable" content="yes" />
<meta name="apple-mobile-web-app-status-bar-style" content="default" />
```

**Ícones** (coloque na pasta `public/`)

- `pwa-192x192.png` e `pwa-512x512.png`, em PNG.
- `apple-touch-icon.png`, 180x180, para o iPhone.
- Um só desenho base basta: o pacote `@vite-pwa/assets-generator` gera os demais tamanhos.

**Pontos de atenção na interface**

- Com `viewport-fit=cover`, a barra inferior precisa de `padding-bottom: env(safe-area-inset-bottom)` para não ficar sob a faixa de gestos do iPhone.
- O service worker guarda só os arquivos do app: ele abre sem internet, mas os dados dependem de conexão. Lançar offline fica fora do MVP.
- O service worker não roda no `npm run dev`. Para testar o PWA, use `npm run build && npm run preview`.

**Como instalar em cada aparelho**

| Aparelho | Navegador | Como instalar |
| --- | --- | --- |
| iPhone | Safari | Compartilhar, depois "Adicionar à Tela de Início" |
| Android | Chrome | Menu (três pontos), depois "Instalar app" |
| PC | Chrome ou Edge | Ícone de instalar na barra de endereço |

## Deploy

O deploy leva uma tarde: o banco fica no Supabase, o front vai para um serviço de hospedagem gratuito e os dois celulares abrem o mesmo link.

1. **Supabase**
   - Crie o projeto e, se houver, escolha a região de São Paulo para menor latência.
   - No editor SQL, rode em ordem: tabelas, RLS e funções de convite, `generate_recurring` e o comando do Realtime.
   - Em Project Settings, Data API, copie a URL do projeto e a chave `anon`.
2. **Código no GitHub**
   - Suba o projeto em um repositório (pode ser privado). Confirme que o `.env` não foi junto.
3. **Hospedagem** (Vercel, Netlify ou Cloudflare Pages)
   - Importe o repositório.
   - Comando de build: `npm run build`. Pasta de saída: `dist`.
   - Cadastre as variáveis `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY`.
4. **Rotas do React Router**
   - Sem um fallback, atualizar a página em `/relatorios` dá erro 404. Na Vercel, crie `vercel.json`; na Netlify, crie `public/_redirects`. O Cloudflare Pages já trata isso.
5. **Supabase, de volta**
   - Em Authentication, URL Configuration, informe como Site URL o endereço publicado do app.
6. **Primeiro uso**
   - Você cria a conta e o household, copia o código de convite e instala o app. Sua esposa cria a conta, entra com o código e instala o app no Android (ou iPhone).
   - Em Authentication, desative novos cadastros.

```json
{ "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }] }
```

```text
/*  /index.html  200
```

O primeiro bloco é o `vercel.json`; o segundo, o `_redirects` da Netlify.

Cada push na branch principal publica uma nova versão automaticamente. Com `registerType: 'autoUpdate'`, os celulares pegam a atualização na próxima vez que abrirem o app.

## Roadmap

1. **Fundação.** Projeto Vite com PWA configurado, Supabase criado, login por e-mail e senha. Pronto quando você e sua esposa entram no app instalado nos dois celulares.
2. **Household e convite.** Tabelas, RLS, `create_household` e `join_household`. Pronto quando sua esposa entra com o código e uma conta de teste não enxerga nenhum dado.
3. **Lançamentos manuais (MVP).** Formulário de entrada e despesa, lista simples e Realtime. Pronto quando o que você lança aparece no celular dela sem recarregar.
4. **Contas fixas.** Cadastro de regras e `generate_recurring` ao abrir o app. Pronto quando as contas do mês surgem sozinhas e não duplicam ao reabrir.
5. **Tela inicial completa.** Seletor de mês, cartões de entradas, despesas e saldo, agrupamento por dia, filtros, editar e apagar. Pronto quando dá para conferir o mês inteiro em poucos segundos.
6. **Relatórios.** Gráfico por categoria, ranking e comparativo com o mês anterior. Pronto quando fica claro, de relance, qual categoria mais pesa.
7. **Acabamento.** Categorias editáveis, exportação em CSV, ícone e cores, ajustes a partir do uso real do casal.

## Limitações e cuidados

Nenhuma limitação do PWA atrapalha o uso planejado; as duas que merecem atenção são o backup dos dados e as notificações no iPhone.

| Ponto | Impacto | O que fazer |
| --- | --- | --- |
| Notificações no iPhone | Funcionam só com o app instalado na tela inicial, a partir do iOS 16.4, e são menos confiáveis que no Android | Tratar lembretes de vencimento como extra, fora do MVP |
| Sem internet | O app abre, mas lançar e consultar dados exige conexão | Aceitar no MVP; criar fila offline só se fizer falta |
| Backup | O plano gratuito do Supabase não deve ser tratado como backup garantido | Incluir exportação em CSV (etapa 7) e exportar todo mês |
| Projeto pausado | Projetos gratuitos sem atividade por cerca de uma semana podem ser pausados | O uso diário evita; se pausar, reative no painel |
| Fora das lojas | O app não aparece na App Store nem na Play Store | Sem impacto para uso pessoal |
| Custo | Os planos gratuitos do Supabase e da hospedagem cobrem duas pessoas | Domínio próprio é opcional e pago |

Os limites dos planos gratuitos mudam com o tempo; confirme na página de preços do Supabase e da hospedagem antes de depender deles. Como são dados financeiros, use senhas fortes nas duas contas e mantenha o cadastro de novos usuários desativado.

<div align="center">

<img src="./docs/screenshots/hero.png" alt="Cofrinho em Dia: telas de início, caixinha, relatórios e tema escuro" width="100%">

# Cofrinho em Dia

**O financeiro do casal, em tempo real, no bolso dos dois.**

![React](https://img.shields.io/badge/React-19-61dafb?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-7-3178c6?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-8-646cff?logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind-4-38bdf8?logo=tailwindcss&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-Postgres%20%2B%20RLS-3ecf8e?logo=supabase&logoColor=white)
![PWA](https://img.shields.io/badge/PWA-instal%C3%A1vel-0f766e)

</div>

## Sobre

O Cofrinho em Dia é um PWA para **duas pessoas** lançarem e consultarem o mesmo financeiro. O que um registra, o outro vê na hora, e o outro ainda recebe uma notificação no celular. Instala na tela inicial do iPhone, do Android e do PC, sem App Store e sem custo de publicação.

Ele nasceu de uma necessidade simples: saber, a qualquer momento, quanto entrou, quanto saiu, para onde o dinheiro foi e quanto ainda dá para gastar na viagem do fim do ano.

## Funcionalidades

- **Lançamentos rápidos**: despesas e entradas com valor, categoria, data e descrição. A categoria mais usada já vem selecionada e a data começa em hoje.
- **Visão do mês**: entradas, despesas e saldo do mês, navegação mês a mês e filtros por pessoa, tipo e categoria.
- **Modo planilha** (no computador): a lista do mês vira uma tabela editável. Dá para corrigir data, tipo, descrição, categoria, caixinha, valor e CNPJ direto na célula, lançar numa linha no topo e apagar, com o total do período no rodapé.
- **Saldo contínuo**: a soma do saldo de todos os meses até o mês escolhido, ou seja, quanto sobrou (ou faltou) de verdade.
- **Contas fixas**: aluguel, salário, internet e outras são lançados automaticamente todo mês. Dá para pausar, editar e definir início e fim.
- **Caixinhas**: dois tipos, escolhidos ao criar.
  - **Controlar um gasto**: um limite e um período para um objetivo, como uma viagem ou o Natal. A barra de progresso muda de cor perto do limite, mostra quanto resta por dia e detalha o gasto por categoria e por pessoa. Nada é bloqueado.
  - **Juntar dinheiro** (meta de economia): um valor e um prazo, como uma reserva de emergência. O progresso usa o seu saldo contínuo atual, limitado à meta. O app estima quanto guardar por mês, por semana e por dia, avisa quando você está abaixo do ritmo e marca a meta como atingida. As metas não recebem despesas.
- **Relatórios**: resumo por mês, 3 meses ou ano, com comparação com o período anterior, evolução do saldo, despesas por categoria e saldo por pessoa.
- **Relatório de CNPJ**: marque um lançamento como relacionado ao CNPJ e veja entradas, despesas e resultado separados, sem sair do saldo geral.
- **Tempo real**: o lançamento de um aparece na tela do outro sem recarregar.
- **Notificações push**: aviso quando o outro lança algo e alerta quando uma caixinha de gasto chega a 80% e 100% do limite, ou quando uma meta de economia chega a 80% e 100% do valor.
- **Tema claro, escuro ou do sistema**.
- **Categorias personalizáveis**: nome e cor de cada uma, para despesas e entradas.
- **Backup em CSV** de todos os lançamentos.
- **Privacidade**: cada casal só enxerga os próprios dados (Row Level Security no Postgres) e não há servidor próprio para manter.

## Telas

> Os valores e nomes dos prints são fictícios.

### Entrar e lançar

<table>
  <tr>
    <td align="center"><img src="./docs/screenshots/login.png" width="240" alt="Tela de login"><br><sub><b>Login e cadastro</b></sub></td>
    <td align="center"><img src="./docs/screenshots/home.png" width="240" alt="Tela inicial"><br><sub><b>Início: saldo do mês e saldo contínuo</b></sub></td>
    <td align="center"><img src="./docs/screenshots/lancar.png" width="240" alt="Novo lançamento"><br><sub><b>Novo lançamento</b></sub></td>
  </tr>
</table>

### Modo planilha

No computador, o alternador **Lista / Planilha** da tela inicial troca a lista por uma tabela editável. Enter desce para a linha de baixo, Esc desfaz a edição e a linha do topo lança um novo item. No celular, a lista continua sendo a única visão.

<img src="./docs/screenshots/planilha.png" alt="Modo planilha no computador" width="100%">

### Caixinhas e contas fixas

<table>
  <tr>
    <td align="center"><img src="./docs/screenshots/caixinhas.png" width="240" alt="Lista de caixinhas"><br><sub><b>Caixinhas de gasto e metas de economia</b></sub></td>
    <td align="center"><img src="./docs/screenshots/caixinha-detalhe.png" width="240" alt="Detalhe de uma caixinha de gasto"><br><sub><b>Gasto: por categoria e por pessoa</b></sub></td>
    <td align="center"><img src="./docs/screenshots/caixinha-meta.png" width="240" alt="Detalhe de uma meta de economia"><br><sub><b>Meta: progresso e quanto guardar</b></sub></td>
  </tr>
  <tr>
    <td align="center"><img src="./docs/screenshots/caixinha-nova.png" width="240" alt="Nova caixinha: juntar dinheiro"><br><sub><b>Nova caixinha: controlar ou juntar</b></sub></td>
    <td align="center"><img src="./docs/screenshots/fixas.png" width="240" alt="Contas fixas"><br><sub><b>Contas fixas automáticas</b></sub></td>
    <td></td>
  </tr>
</table>

### Relatórios

<table>
  <tr>
    <td align="center"><img src="./docs/screenshots/relatorios.png" width="240" alt="Resumo e evolução do saldo"><br><sub><b>Resumo e evolução do saldo</b></sub></td>
    <td align="center"><img src="./docs/screenshots/relatorios-3.png" width="240" alt="Despesas por categoria e saldo por pessoa"><br><sub><b>Categorias e saldo por pessoa</b></sub></td>
    <td align="center"><img src="./docs/screenshots/relatorios-4.png" width="240" alt="Relatório de CNPJ"><br><sub><b>Relatório de CNPJ</b></sub></td>
  </tr>
</table>

No computador, os relatórios usam a tela inteira:

<img src="./docs/screenshots/relatorios-desktop.png" alt="Relatórios no computador" width="100%">

### Tema escuro

<table>
  <tr>
    <td align="center"><img src="./docs/screenshots/home-dark.png" width="240" alt="Início no tema escuro"><br><sub><b>Início</b></sub></td>
    <td align="center"><img src="./docs/screenshots/configuracoes-dark.png" width="240" alt="Configurações no tema escuro"><br><sub><b>Configurações</b></sub></td>
  </tr>
</table>

## Como funciona

Os aparelhos baixam o app da hospedagem estática e conversam direto com o Supabase, que cuida do login, do banco e da sincronização em tempo real.

```mermaid
flowchart LR
  A["Celular 1 (PWA)"] <--> S[(Supabase<br/>Postgres + RLS + Realtime)]
  B["Celular 2 (PWA)"] <--> S
  S -- "Edge Function + Web Push" --> B
  S -- "Edge Function + Web Push" --> A
```

| Camada | Tecnologia |
| --- | --- |
| Front | React + TypeScript + Vite |
| Visual | Tailwind CSS |
| PWA | vite-plugin-pwa (service worker próprio em `injectManifest`) |
| Gráficos | Recharts |
| Dados no front | TanStack Query |
| Rotas | React Router |
| Backend | Supabase (Auth, Postgres, Row Level Security, Realtime, Edge Functions) |
| Hospedagem | Vercel, Netlify ou Cloudflare Pages |

Para o modelo de dados, a segurança e as decisões de projeto, veja o [documento de implementação](<./docs/Cofrinho em Dia (PWA) Documento de Implementação.md>).

## Como usar

1. **Crie sua conta** e informe seu nome. Quem entra primeiro cria o financeiro e recebe um **código de convite**.
2. **Convide o outro membro**: ele cria a conta e entra com o código (o financeiro aceita até 2 pessoas).
3. **Instale o app** na tela inicial (no iPhone, em Compartilhar > Adicionar à Tela de Início) e ative as notificações em Configurações. O passo a passo com imagens, para iPhone e Android, está no [tutorial em PDF](<./docs/Tutorial de Instalação do Cofrinho.pdf>).
4. **Cadastre as contas fixas** e, se quiser, crie uma caixinha para controlar um gasto ou juntar dinheiro até uma data.
5. A partir daí, é só lançar: o resto (saldos, relatórios e avisos) se atualiza sozinho.

## Licença, termos e privacidade

- Código sob a [licença MIT](./LICENSE).
- [Termos de Uso](./TERMOS_DE_USO.md) e [Política de Privacidade](./POLITICA_DE_PRIVACIDADE.md) da instância mantida pelo autor. Se você publicar a sua própria cópia, adapte os dois documentos (nome do responsável, contato e provedores usados) e troque o nome e o ícone.

## Para quem quer rodar o projeto

O passo a passo abaixo cobre o ambiente local, o deploy e as notificações push. O app é feito para um único casal: cada instalação usa o seu próprio projeto no Supabase.

## Rodando localmente

1. No Supabase, rode [supabase/schema.sql](./supabase/schema.sql) no editor SQL. Se o banco já existia, rode apenas as migrações novas de [supabase/migrations](./supabase/migrations) (ex.: `001_is_business.sql`, que adiciona a marcação de CNPJ; `005_envelopes.sql`, que cria as caixinhas e exige Postgres 15+; `006_envelope_savings.sql`, que adiciona as metas de economia às caixinhas).
2. Copie `.env.example` para `.env` e preencha a URL e a chave `anon` (nunca a `service_role`).
3. `npm install` e `npm run dev`.

Para testar o PWA (service worker): `npm run build && npm run preview`.

## Scripts

- `npm run dev`: servidor de desenvolvimento
- `npm run build`: checagem de tipos e build de produção (`dist`)
- `npm run lint`: oxlint

Os ícones (`pwa-*.png`, `maskable-icon-512x512.png`, `apple-touch-icon-180x180.png` e `favicon.ico`) ficam em `public/` e são mantidos à mão.

## Deploy

Hospedagem estática (Vercel, Netlify ou Cloudflare Pages): build `npm run build`, saída `dist`, variáveis `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` e `VITE_VAPID_PUBLIC_KEY`. O fallback de rotas está em `vercel.json` e `public/_redirects`. Depois que os dois criarem conta, desative novos cadastros em Authentication no Supabase.

## Notificações push

Quando alguém lança uma despesa ou entrada, o outro membro recebe uma notificação (contas fixas geradas automaticamente não notificam). Se uma despesa lançada em uma caixinha de gasto fizer o gasto cruzar 80% ou 100% do limite, os dois membros (inclusive quem lançou) recebem um alerta extra, uma única vez por marco. O mesmo vale para as metas de economia ativas: se um lançamento (entrada ou despesa) fizer o saldo contínuo cruzar 80% ou 100% da meta, os dois recebem o alerta. Funciona no plano free do Supabase.

1. Gere as chaves VAPID: `npx web-push generate-vapid-keys`. A pública vai em `VITE_VAPID_PUBLIC_KEY` (`.env` e Vercel); a privada nunca vai para o repositório.
2. Rode [supabase/migrations/004_push_subscriptions.sql](./supabase/migrations/004_push_subscriptions.sql) no editor SQL (bancos novos já a recebem via `schema.sql`).
3. Configure os secrets e publique a função (Supabase CLI):
   ```
   supabase secrets set VAPID_PUBLIC_KEY=... VAPID_PRIVATE_KEY=... VAPID_SUBJECT=mailto:voce@exemplo.com
   supabase functions deploy notify-transaction
   ```
4. Faça o deploy do app e, em cada aparelho, abra Configurações e toque em "Ativar neste aparelho". No iPhone (iOS 16.4+) o app precisa estar instalado na Tela de Início e aberto pelo ícone.

O service worker personalizado fica em [src/sw.ts](./src/sw.ts) (`injectManifest`).

Depois de alterar a função (ex.: alertas de caixinha ou de meta), publique de novo: `supabase functions deploy notify-transaction`. Nenhum secret novo é necessário.

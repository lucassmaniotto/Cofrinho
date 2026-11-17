# Cofrinho em Dia

PWA em React para duas pessoas lançarem e consultarem o mesmo financeiro em tempo real. Stack: React + TypeScript + Vite, Tailwind, TanStack Query, React Router, Recharts, Supabase e `vite-plugin-pwa`. Veja o [documento de implementação](<./Cofrinho em Dia (PWA) Documento de Implementação.md>).

## Rodando localmente

1. No Supabase, rode [supabase/schema.sql](./supabase/schema.sql) no editor SQL. Se o banco já existia, rode apenas as migrações novas de [supabase/migrations](./supabase/migrations) (ex.: `001_is_business.sql`, que adiciona a marcação de CNPJ).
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

Quando alguém lança uma despesa ou entrada, o outro membro recebe uma notificação (contas fixas geradas automaticamente não notificam). Funciona no plano free do Supabase.

1. Gere as chaves VAPID: `npx web-push generate-vapid-keys`. A pública vai em `VITE_VAPID_PUBLIC_KEY` (`.env` e Vercel); a privada nunca vai para o repositório.
2. Rode [supabase/migrations/004_push_subscriptions.sql](./supabase/migrations/004_push_subscriptions.sql) no editor SQL (bancos novos já a recebem via `schema.sql`).
3. Configure os secrets e publique a função (Supabase CLI):
   ```
   supabase secrets set VAPID_PUBLIC_KEY=... VAPID_PRIVATE_KEY=... VAPID_SUBJECT=mailto:voce@exemplo.com
   supabase functions deploy notify-transaction
   ```
4. Faça o deploy do app e, em cada aparelho, abra Configurações e toque em "Ativar neste aparelho". No iPhone (iOS 16.4+) o app precisa estar instalado na Tela de Início e aberto pelo ícone.

O service worker personalizado fica em [src/sw.ts](./src/sw.ts) (`injectManifest`).

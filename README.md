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

Hospedagem estática (Vercel, Netlify ou Cloudflare Pages): build `npm run build`, saída `dist`, variáveis `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY`. O fallback de rotas está em `vercel.json` e `public/_redirects`. Depois que os dois criarem conta, desative novos cadastros em Authentication no Supabase.

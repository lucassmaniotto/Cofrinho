// @ts-nocheck Roda em Deno (Supabase Edge Functions); o TypeScript do editor resolve como Node.
// Envia push para os outros membros do financeiro quando alguém lança uma transação.
// Secrets: VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT (SUPABASE_* já vêm prontos).
import { createClient } from '@supabase/supabase-js'
import webpush from 'web-push'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

const MAX_AGE_MS = 5 * 60 * 1000

const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  try {
    return await handle(req)
  } catch (err) {
    console.error('notify-transaction error', err)
    return json({ error: err instanceof Error ? err.message : String(err) }, 500)
  }
})

async function handle(req: Request) {
  const authorization = req.headers.get('Authorization')
  if (!authorization) return json({ error: 'unauthorized' }, 401)

  const userClient = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, {
    global: { headers: { Authorization: authorization } },
  })
  const { data: userData, error: userError } = await userClient.auth.getUser()
  if (userError || !userData.user) return json({ error: 'unauthorized' }, 401)
  const userId = userData.user.id

  const { transaction_id } = await req.json().catch(() => ({}))
  if (typeof transaction_id !== 'string') return json({ error: 'transaction_id obrigatório' }, 400)

  // A leitura passa pelo RLS: só enxerga transações do próprio financeiro.
  const { data: tx } = await userClient
    .from('transactions')
    .select('household_id, kind, description, amount, created_by, created_at, recurring_rule_id')
    .eq('id', transaction_id)
    .maybeSingle()
  if (!tx) return json({ error: 'not found' }, 404)
  if (tx.created_by !== userId || tx.recurring_rule_id) return json({ sent: 0 })
  if (Date.now() - new Date(tx.created_at).getTime() > MAX_AGE_MS) return json({ sent: 0 })

  const { data: me } = await userClient.from('members').select('display_name').eq('user_id', userId).maybeSingle()

  const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
  const { data: subs } = await admin
    .from('push_subscriptions')
    .select('endpoint, p256dh, auth')
    .eq('household_id', tx.household_id)
    .neq('user_id', userId)
  if (!subs?.length) return json({ sent: 0 })

  webpush.setVapidDetails(
    Deno.env.get('VAPID_SUBJECT')!,
    Deno.env.get('VAPID_PUBLIC_KEY')!,
    Deno.env.get('VAPID_PRIVATE_KEY')!,
  )

  const who = me?.display_name ?? 'Alguém'
  const payload = JSON.stringify({
    title: tx.kind === 'income' ? `${who} lançou uma entrada` : `${who} lançou uma despesa`,
    body: `${brl.format(Number(tx.amount))} · ${tx.description}`,
    url: '/',
  })

  const expired: string[] = []
  const failed: { status?: number; message: string }[] = []
  let sent = 0
  await Promise.all(
    subs.map(async (s) => {
      try {
        await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, payload, {
          TTL: 60 * 60 * 24,
        })
        sent++
      } catch (err) {
        const { statusCode, body } = err as { statusCode?: number; body?: string }
        if (statusCode === 404 || statusCode === 410) expired.push(s.endpoint)
        else {
          console.error('push failed', statusCode, body, err)
          failed.push({ status: statusCode, message: body ?? String(err) })
        }
      }
    }),
  )
  if (expired.length) await admin.from('push_subscriptions').delete().in('endpoint', expired)

  return json({ sent, expired: expired.length, failed })
}

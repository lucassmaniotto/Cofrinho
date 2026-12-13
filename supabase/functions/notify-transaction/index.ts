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
    .select('household_id, kind, description, amount, date, created_by, created_at, recurring_rule_id, envelope_id')
    .eq('id', transaction_id)
    .maybeSingle()
  if (!tx) return json({ error: 'not found' }, 404)
  if (tx.created_by !== userId || tx.recurring_rule_id) return json({ sent: 0 })
  if (Date.now() - new Date(tx.created_at).getTime() > MAX_AGE_MS) return json({ sent: 0 })

  const { data: me } = await userClient.from('members').select('display_name').eq('user_id', userId).maybeSingle()

  const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
  const { data: subs } = await admin
    .from('push_subscriptions')
    .select('user_id, endpoint, p256dh, auth')
    .eq('household_id', tx.household_id)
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

  async function deliver(targets: typeof subs, message: string) {
    await Promise.all(
      targets.map(async (s) => {
        try {
          await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, message, {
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
  }

  await deliver(subs.filter((s) => s.user_id !== userId), payload)

  // Os alertas de caixinha vão para todos (inclusive o autor) e nunca podem derrubar o aviso normal.
  try {
    const alerts = [await envelopeAlert(userClient, tx), ...(await savingAlerts(userClient, tx))]
    for (const alert of alerts) {
      if (alert) await deliver(subs, JSON.stringify({ ...alert, url: '/caixinhas' }))
    }
  } catch (err) {
    console.error('envelope alert failed', err)
  }

  if (expired.length) await admin.from('push_subscriptions').delete().in('endpoint', expired)

  return json({ sent, expired: expired.length, failed })
}

const PAGE_SIZE = 1000

// Avisa só quando este lançamento cruzou 80% ou 100% do limite (antes < marco <= depois).
// Se cruzar os dois de uma vez, vale o de 100%. Trabalha em centavos para evitar erro de ponto flutuante.
async function envelopeAlert(
  client: ReturnType<typeof createClient>,
  tx: { kind: string; amount: number | string; envelope_id: string | null },
) {
  if (tx.kind !== 'expense' || !tx.envelope_id) return null

  const { data: envelope } = await client
    .from('envelopes')
    .select('name, limit_amount')
    .eq('id', tx.envelope_id)
    .eq('kind', 'spending')
    .maybeSingle()
  if (!envelope) return null

  let after = 0
  for (let offset = 0; ; offset += PAGE_SIZE) {
    const { data, error } = await client
      .from('transactions')
      .select('amount')
      .eq('envelope_id', tx.envelope_id)
      .eq('kind', 'expense')
      .order('id')
      .range(offset, offset + PAGE_SIZE - 1)
    if (error) throw error
    for (const row of data) after += Math.round(Number(row.amount) * 100)
    if (data.length < PAGE_SIZE) break
  }

  const limit = Math.round(Number(envelope.limit_amount) * 100)
  const before = after - Math.round(Number(tx.amount) * 100)
  const crossed = (mark: number) => before * 100 < limit * mark && limit * mark <= after * 100

  if (crossed(100)) {
    return {
      title: `Caixinha ${envelope.name} estourou`,
      body: `Passou ${brl.format((after - limit) / 100)} do limite de ${brl.format(limit / 100)}`,
    }
  }
  if (crossed(80)) {
    return {
      title: `Caixinha ${envelope.name} chegou a 80%`,
      body: `Restam ${brl.format((limit - after) / 100)} do limite de ${brl.format(limit / 100)}`,
    }
  }
  return null
}

const TIME_ZONE = 'America/Sao_Paulo'

// Metas de economia: o progresso é o saldo contínuo até o fim do mês atual (como no app), limitado
// à meta. Qualquer lançamento (entrada ou despesa) pode fazer o saldo cruzar 80% ou 100% da meta.
async function savingAlerts(
  client: ReturnType<typeof createClient>,
  tx: { kind: string; amount: number | string; date: string },
) {
  const today = new Date().toLocaleDateString('en-CA', { timeZone: TIME_ZONE })

  const { data: envelopes, error: envelopesError } = await client
    .from('envelopes')
    .select('name, limit_amount')
    .eq('kind', 'saving')
    .eq('archived', false)
    .lte('start_date', today)
    .gte('end_date', today)
  if (envelopesError) throw envelopesError
  if (!envelopes?.length) return []

  // Um lançamento depois do mês atual ainda não entra no saldo contínuo.
  const [year, month] = today.split('-').map(Number)
  const monthEnd = new Date(Date.UTC(year, month, 0)).toISOString().slice(0, 10)
  if (tx.date > monthEnd) return []

  let after = 0
  for (let offset = 0; ; offset += PAGE_SIZE) {
    const { data, error } = await client
      .from('transactions')
      .select('kind, amount')
      .lte('date', monthEnd)
      .order('id')
      .range(offset, offset + PAGE_SIZE - 1)
    if (error) throw error
    for (const row of data) after += (row.kind === 'income' ? 1 : -1) * Math.round(Number(row.amount) * 100)
    if (data.length < PAGE_SIZE) break
  }
  const before = after - (tx.kind === 'income' ? 1 : -1) * Math.round(Number(tx.amount) * 100)

  return envelopes.map((envelope) => {
    const target = Math.round(Number(envelope.limit_amount) * 100)
    const clamp = (value: number) => Math.min(Math.max(value, 0), target)
    const saved = clamp(after)
    const crossed = (mark: number) => clamp(before) * 100 < target * mark && target * mark <= saved * 100

    if (crossed(100)) {
      return {
        title: `Meta ${envelope.name} atingida`,
        body: `O saldo contínuo já cobre os ${brl.format(target / 100)} da meta`,
      }
    }
    if (crossed(80)) {
      return {
        title: `Meta ${envelope.name} chegou a 80%`,
        body: `Faltam ${brl.format((target - saved) / 100)} para os ${brl.format(target / 100)} da meta`,
      }
    }
    return null
  })
}

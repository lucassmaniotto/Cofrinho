import type { Transaction } from './types'

export type EnvelopeStatus = 'upcoming' | 'active' | 'ended'
export type EnvelopeLevel = 'normal' | 'warning' | 'over'

export interface EnvelopeProgress {
  spent: number
  remaining: number
  overBy: number
  /** Percentual real (pode passar de 100). */
  pct: number
  status: EnvelopeStatus
  level: EnvelopeLevel
  /** Restante por dia; nulo quando encerrada ou sem saldo. */
  perDay: number | null
}

export const WARNING_PCT = 80

const dayNumber = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number)
  return Date.UTC(y, m - 1, d) / 86_400_000
}

export function envelopeProgress(
  envelope: { limit_amount: number | string; start_date: string; end_date: string },
  spent: number,
  today: string,
): EnvelopeProgress {
  const limit = Number(envelope.limit_amount)
  const pct = limit > 0 ? (spent / limit) * 100 : 0
  const remaining = limit - spent
  const status: EnvelopeStatus =
    today < envelope.start_date ? 'upcoming' : today > envelope.end_date ? 'ended' : 'active'
  const level: EnvelopeLevel = pct >= 100 ? 'over' : pct >= WARNING_PCT ? 'warning' : 'normal'

  let perDay: number | null = null
  if (status !== 'ended' && remaining > 0) {
    const from = status === 'upcoming' ? envelope.start_date : today
    const days = dayNumber(envelope.end_date) - dayNumber(from) + 1
    perDay = remaining / days
  }

  return { spent, remaining, overBy: Math.max(0, -remaining), pct, status, level, perDay }
}

/** Caixinhas ativas cujo período contém a data; só há pré-seleção se for exatamente uma. */
export function envelopeForDate<T extends { start_date: string; end_date: string; archived: boolean }>(
  envelopes: T[],
  date: string,
): T | null {
  const matches = envelopes.filter((e) => !e.archived && e.start_date <= date && date <= e.end_date)
  return matches.length === 1 ? matches[0] : null
}

export type SpentRow = Pick<Transaction, 'envelope_id' | 'amount' | 'category_id' | 'created_by' | 'date'>

export function totalsBy(rows: SpentRow[], key: (row: SpentRow) => string): Map<string, number> {
  const totals = new Map<string, number>()
  for (const row of rows) {
    const k = key(row)
    totals.set(k, (totals.get(k) ?? 0) + Number(row.amount))
  }
  return totals
}

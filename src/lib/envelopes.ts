import type { Transaction } from './types'
import { formatBRL } from './format'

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

/** Caixinhas de gasto ativas cujo período contém a data; só há pré-seleção se for exatamente uma. */
export function envelopeForDate<T extends { start_date: string; end_date: string; archived: boolean; kind: string }>(
  envelopes: T[],
  date: string,
): T | null {
  const matches = envelopes.filter((e) => e.kind === 'spending' && !e.archived && e.start_date <= date && date <= e.end_date)
  return matches.length === 1 ? matches[0] : null
}

export type SavingLevel = 'normal' | 'behind' | 'done'

export interface SavingProgress {
  saved: number
  remaining: number
  /** Percentual da meta (0 a 100). */
  pct: number
  status: EnvelopeStatus
  level: SavingLevel
  /** Quanto já deveria estar guardado hoje para manter um ritmo linear até o prazo. */
  expected: number
  /** Falta para o ritmo ideal; 0 quando em dia. */
  behindBy: number
  /** Valor a guardar por dia/semana/mês para fechar a meta; nulo quando encerrada ou concluída. */
  perDay: number | null
  perWeek: number | null
  perMonth: number | null
}

const DAYS_PER_MONTH = 30.4375

/** O valor guardado é o saldo contínuo, limitado entre 0 e a meta. */
export function savingProgress(
  envelope: { limit_amount: number | string; start_date: string; end_date: string },
  balance: number,
  today: string,
): SavingProgress {
  const target = Number(envelope.limit_amount)
  const saved = Math.min(Math.max(balance, 0), target)
  const remaining = target - saved
  const pct = target > 0 ? (saved / target) * 100 : 0
  const status: EnvelopeStatus =
    today < envelope.start_date ? 'upcoming' : today > envelope.end_date ? 'ended' : 'active'

  const totalDays = dayNumber(envelope.end_date) - dayNumber(envelope.start_date) + 1
  // Só dias já concluídos contam para o ritmo: no próprio dia ainda dá tempo de guardar.
  const elapsed =
    status === 'ended' ? totalDays : Math.min(totalDays, Math.max(0, dayNumber(today) - dayNumber(envelope.start_date)))
  const expected = status === 'upcoming' ? 0 : (target * elapsed) / totalDays
  const done = saved >= target
  const behindBy = done || status === 'upcoming' ? 0 : Math.max(0, expected - saved)
  const level: SavingLevel = done ? 'done' : behindBy > 0.005 ? 'behind' : 'normal'

  let perDay: number | null = null
  let perWeek: number | null = null
  let perMonth: number | null = null
  if (status !== 'ended' && !done) {
    const from = status === 'upcoming' ? envelope.start_date : today
    const daysLeft = dayNumber(envelope.end_date) - dayNumber(from) + 1
    perDay = remaining / daysLeft
    perWeek = remaining / Math.max(1, daysLeft / 7)
    perMonth = remaining / Math.max(1, daysLeft / DAYS_PER_MONTH)
  }

  return { saved, remaining, pct, status, level, expected, behindBy, perDay, perWeek, perMonth }
}

export type SpentRow = Pick<Transaction, 'envelope_id' | 'amount' | 'category_id' | 'created_by' | 'date'>

/** Resumo de uma frase usado na lista e na tela inicial. */
export function savingMessage({ level, status, remaining, behindBy }: SavingProgress) {
  if (level === 'done') return 'Meta atingida!'
  if (status === 'ended') return `Prazo encerrado, faltaram ${formatBRL(remaining)}`
  if (level === 'behind') return `Atrasado em ${formatBRL(behindBy)} · faltam ${formatBRL(remaining)}`
  return `${status === 'upcoming' ? 'Faltam' : 'Em dia · faltam'} ${formatBRL(remaining)}`
}

export function totalsBy(rows: SpentRow[], key: (row: SpentRow) => string): Map<string, number> {
  const totals = new Map<string, number>()
  for (const row of rows) {
    const k = key(row)
    totals.set(k, (totals.get(k) ?? 0) + Number(row.amount))
  }
  return totals
}

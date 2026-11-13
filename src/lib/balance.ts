import { shiftMonth } from './format'

export interface MonthTotals {
  income: number
  expense: number
}

export type MonthlyTotals = Record<string, MonthTotals>

export interface BalanceRow {
  month: string
  income: number
  expense: number
  /** Saldo do mês (entradas - despesas). */
  balance: number
  /** Saldo contínuo: soma do saldo de todos os meses até este. */
  cumulative: number
}

/** Saldo contínuo até o fim do mês informado, somando todo o histórico. */
export function cumulativeUntil(totals: MonthlyTotals, month: string): number {
  let sum = 0
  for (const [key, t] of Object.entries(totals)) {
    if (key <= month) sum += t.income - t.expense
  }
  return sum
}

/** Uma linha por mês de `from` a `to` (inclusive), com o saldo contínuo carregado do histórico. */
export function buildBalanceRows(totals: MonthlyTotals, from: string, to: string): BalanceRow[] {
  const rows: BalanceRow[] = []
  let cumulative = cumulativeUntil(totals, shiftMonth(from, -1))
  for (let month = from; month <= to; month = shiftMonth(month, 1)) {
    const { income, expense } = totals[month] ?? { income: 0, expense: 0 }
    const balance = income - expense
    cumulative += balance
    rows.push({ month, income, expense, balance, cumulative })
  }
  return rows
}

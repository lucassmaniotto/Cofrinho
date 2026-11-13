const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })

export const formatBRL = (value: number | string) => brl.format(Number(value))

/** Mantém só dígitos, vírgula e ponto (inclusive ao colar). */
export const sanitizeAmountInput = (input: string) => input.replace(/[^\d.,]/g, '')

export function parseAmount(input: string): number {
  const cleaned = input.trim().replace(/\s/g, '').replace(/^R\$/, '')
  const normalized = cleaned.includes(',') ? cleaned.replace(/\./g, '').replace(',', '.') : cleaned
  const value = Number(normalized)
  return Number.isFinite(value) ? Math.round(value * 100) / 100 : NaN
}

const pad = (n: number) => String(n).padStart(2, '0')

export const toISODate = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`

export const today = () => toISODate(new Date())

/** Month keys look like "2026-11". */
export const monthKeyOf = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}`

export const currentMonthKey = () => monthKeyOf(new Date())

export function shiftMonth(key: string, delta: number): string {
  const [y, m] = key.split('-').map(Number)
  return monthKeyOf(new Date(y, m - 1 + delta, 1))
}

export const firstDayOfMonth = (key: string) => `${key}-01`

export function lastDayOfMonth(key: string): string {
  const [y, m] = key.split('-').map(Number)
  return toISODate(new Date(y, m, 0))
}

export function formatMonth(key: string): string {
  const [y, m] = key.split('-').map(Number)
  const label = new Date(y, m - 1, 1).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })
  return label.charAt(0).toUpperCase() + label.slice(1)
}

export function parseISODate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export function formatDayHeading(iso: string): string {
  const label = parseISODate(iso).toLocaleDateString('pt-BR', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
  })
  return label.charAt(0).toUpperCase() + label.slice(1)
}

export const formatShortDate = (iso: string) =>
  parseISODate(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' })

export const DEFAULT_COLORS = [
  '#0f766e', '#2563eb', '#7c3aed', '#db2777', '#ea580c', '#ca8a04', '#16a34a', '#64748b',
]

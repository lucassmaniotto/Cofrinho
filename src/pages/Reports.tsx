import { useMemo, useState } from 'react'
import CategoryChart, { type CategoryTotal } from '../components/CategoryChart'
import MonthPicker from '../components/MonthPicker'
import Page from '../components/Page'
import { cardClass } from '../components/ui'
import { useTransactions } from '../hooks/useTransactions'
import {
  currentMonthKey,
  DEFAULT_COLORS,
  firstDayOfMonth,
  formatBRL,
  lastDayOfMonth,
  shiftMonth,
} from '../lib/format'
import type { Transaction } from '../lib/types'

type Period = 'month' | '3months' | 'year'

const PERIODS: { id: Period; label: string }[] = [
  { id: 'month', label: 'Mês' },
  { id: '3months', label: '3 meses' },
  { id: 'year', label: 'Ano' },
]

function rangeFor(period: Period, anchor: string) {
  if (period === 'month') return { from: anchor, to: anchor, size: 1 }
  if (period === '3months') return { from: shiftMonth(anchor, -2), to: anchor, size: 3 }
  const year = anchor.slice(0, 4)
  return { from: `${year}-01`, to: `${year}-12`, size: 12 }
}

function sumByCategory(expenses: Transaction[]) {
  const map = new Map<string, { name: string; color: string; total: number }>()
  for (const t of expenses) {
    const key = t.category_id ?? 'sem-categoria'
    const entry = map.get(key) ?? { name: t.categories?.name ?? 'Sem categoria', color: t.categories?.color ?? '#94a3b8', total: 0 }
    entry.total += Number(t.amount)
    map.set(key, entry)
  }
  return map
}

export default function Reports() {
  const [period, setPeriod] = useState<Period>('month')
  const [anchor, setAnchor] = useState(currentMonthKey)

  const current = rangeFor(period, anchor)
  const prevAnchor = shiftMonth(current.to, -current.size)
  const previous = { from: shiftMonth(current.from, -current.size), to: prevAnchor }

  const { data: currentRows = [], isLoading } = useTransactions(firstDayOfMonth(current.from), lastDayOfMonth(current.to))
  const { data: previousRows = [] } = useTransactions(firstDayOfMonth(previous.from), lastDayOfMonth(previous.to))

  const { rows, total, previousMap, previousTotal } = useMemo(() => {
    const currentMap = sumByCategory(currentRows.filter((t) => t.kind === 'expense'))
    const previousMap = sumByCategory(previousRows.filter((t) => t.kind === 'expense'))
    const rows: CategoryTotal[] = [...currentMap.entries()]
      .map(([key, v], i) => ({ key, name: v.name, color: v.color || DEFAULT_COLORS[i % DEFAULT_COLORS.length], total: v.total }))
      .sort((a, b) => b.total - a.total)
    const sum = (m: typeof currentMap) => [...m.values()].reduce((s, v) => s + v.total, 0)
    return { rows, total: sum(currentMap), previousMap, previousTotal: sum(previousMap) }
  }, [currentRows, previousRows])

  const delta = (now: number, before: number) => {
    if (before === 0) return null
    const pct = ((now - before) / before) * 100
    return { pct, up: pct > 0 }
  }
  const totalDelta = delta(total, previousTotal)
  const periodLabel = period === 'month' ? 'mês anterior' : period === '3months' ? '3 meses anteriores' : 'ano anterior'

  return (
    <Page title="Relatórios">
      <div className="mb-4 flex rounded-xl bg-slate-200 p-1">
        {PERIODS.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => setPeriod(p.id)}
            className={`flex-1 rounded-lg py-2 font-semibold ${period === p.id ? 'bg-white text-brand-700 shadow-sm' : 'text-slate-500'}`}
          >
            {p.label}
          </button>
        ))}
      </div>

      <MonthPicker
        value={anchor}
        onChange={(key) => setAnchor(period === 'year' ? shiftMonth(key, key > anchor ? 11 : -11) : key)}
      />
      {period !== 'month' && (
        <p className="mt-1 text-center text-xs text-slate-500">
          {period === '3months' ? 'Terminando em' : 'Ano de'} {period === 'year' ? anchor.slice(0, 4) : anchor.split('-').reverse().join('/')}
        </p>
      )}

      <div className={`${cardClass} mt-4`}>
        <p className="text-sm text-slate-500">Total de despesas</p>
        <p className="text-2xl font-bold text-red-600">{formatBRL(total)}</p>
        {totalDelta && (
          <p className={`text-sm ${totalDelta.up ? 'text-red-600' : 'text-green-600'}`}>
            {totalDelta.up ? '▲' : '▼'} {Math.abs(totalDelta.pct).toFixed(0)}% vs {periodLabel} ({formatBRL(previousTotal)})
          </p>
        )}
      </div>

      {isLoading ? (
        <p className="py-10 text-center text-slate-500">Carregando…</p>
      ) : rows.length === 0 ? (
        <p className="py-10 text-center text-slate-500">Sem despesas neste período.</p>
      ) : (
        <>
          <div className={`${cardClass} mt-4`}>
            <CategoryChart data={rows} />
          </div>

          <ul className="mt-4 divide-y divide-slate-100 overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200">
            {rows.map((r) => {
              const d = delta(r.total, previousMap.get(r.key)?.total ?? 0)
              return (
                <li key={r.key} className="flex items-center gap-3 px-4 py-3">
                  <span className="h-3 w-3 shrink-0 rounded-full" style={{ background: r.color }} aria-hidden />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{r.name}</p>
                    <p className="text-xs text-slate-500">
                      {total ? ((r.total / total) * 100).toFixed(1) : '0'}% do total
                      {d && (
                        <span className={d.up ? 'text-red-600' : 'text-green-600'}>
                          {' '}· {d.up ? '▲' : '▼'} {Math.abs(d.pct).toFixed(0)}%
                        </span>
                      )}
                    </p>
                  </div>
                  <span className="font-semibold">{formatBRL(r.total)}</span>
                </li>
              )
            })}
          </ul>
        </>
      )}
    </Page>
  )
}

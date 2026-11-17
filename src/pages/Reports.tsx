import { useMemo, useState } from 'react'
import { LuChartLine, LuChartPie, LuTrendingDown, LuTrendingUp, LuWallet } from 'react-icons/lu'
import BalanceChart from '../components/BalanceChart'
import BusinessReport, { type BusinessSummary } from '../components/BusinessReport'
import { type CategoryTotal } from '../components/CategoryChart'
import CategoryPieChart from '../components/CategoryPieChart'
import MonthPicker from '../components/MonthPicker'
import Page from '../components/Page'
import { ReportSection, Stat } from '../components/ReportSection'
import Skeleton from '../components/Skeleton'
import UserBalanceReport from '../components/UserBalanceReport'
import { cardClass } from '../components/ui'
import { useMembers } from '../hooks/useHousehold'
import { useMonthlyTotals, useMonthlyTotalsByUser, useTransactions } from '../hooks/useTransactions'
import { buildBalanceRows } from '../lib/balance'
import {
  currentMonthKey,
  DEFAULT_COLORS,
  firstDayOfMonth,
  formatBRL,
  formatMonth,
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

const sumAmounts = (rows: Transaction[]) => rows.reduce((s, t) => s + Number(t.amount), 0)

const delta = (now: number, before: number) => {
  if (before === 0) return null
  const pct = ((now - before) / before) * 100
  return { pct, up: pct > 0 }
}

const Trend = ({ up }: { up: boolean }) =>
  up ? <LuTrendingUp className="inline" aria-label="aumento" /> : <LuTrendingDown className="inline" aria-label="redução" />

const monthLabel = (key: string) => key.split('-').reverse().join('/')

export default function Reports() {
  const [period, setPeriod] = useState<Period>('month')
  const [anchor, setAnchor] = useState(currentMonthKey)

  const current = rangeFor(period, anchor)
  const previous = { from: shiftMonth(current.from, -current.size), to: shiftMonth(current.to, -current.size) }

  const { data: currentRows = [], isLoading } = useTransactions(firstDayOfMonth(current.from), lastDayOfMonth(current.to))
  const { data: previousRows = [] } = useTransactions(firstDayOfMonth(previous.from), lastDayOfMonth(previous.to))
  const { data: monthlyTotals, isLoading: totalsLoading } = useMonthlyTotals()
  const { data: totalsByUser } = useMonthlyTotalsByUser()
  const { data: members = [] } = useMembers()

  const { categoryRows, previousMap, income, expense, previousExpense, business } = useMemo(() => {
    const expenses = currentRows.filter((t) => t.kind === 'expense')
    const currentMap = sumByCategory(expenses)
    const previousMap = sumByCategory(previousRows.filter((t) => t.kind === 'expense'))
    const toRows = (m: typeof currentMap): CategoryTotal[] =>
      [...m.entries()]
        .map(([key, v], i) => ({ key, name: v.name, color: v.color || DEFAULT_COLORS[i % DEFAULT_COLORS.length], total: v.total }))
        .sort((a, b) => b.total - a.total)

    const businessRows = currentRows.filter((t) => t.is_business)
    const businessExpenses = businessRows.filter((t) => t.kind === 'expense')
    const business: BusinessSummary = {
      income: sumAmounts(businessRows.filter((t) => t.kind === 'income')),
      expense: sumAmounts(businessExpenses),
      count: businessRows.length,
      categories: toRows(sumByCategory(businessExpenses)),
    }
    return {
      categoryRows: toRows(currentMap),
      previousMap,
      income: sumAmounts(currentRows.filter((t) => t.kind === 'income')),
      expense: sumAmounts(expenses),
      previousExpense: sumAmounts(previousRows.filter((t) => t.kind === 'expense')),
      business,
    }
  }, [currentRows, previousRows])

  const balanceRows = useMemo(
    () => buildBalanceRows(monthlyTotals ?? {}, period === 'month' ? shiftMonth(anchor, -5) : current.from, current.to),
    [monthlyTotals, period, anchor, current.from, current.to],
  )
  const endCumulative = balanceRows[balanceRows.length - 1]?.cumulative ?? 0

  const expenseDelta = delta(expense, previousExpense)
  const previousLabel = period === 'month' ? 'mês anterior' : period === '3months' ? '3 meses anteriores' : 'ano anterior'
  const periodNoun = period === 'month' ? 'do mês' : 'do período'

  return (
    <Page title="Relatórios" wide>
      <div className="mx-auto max-w-xl lg:flex lg:max-w-none lg:items-start lg:justify-between lg:gap-6">
        <div className="mb-4 flex rounded-xl bg-slate-200 p-1 lg:mb-0 lg:w-80">
          {PERIODS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setPeriod(p.id)}
              className={`flex-1 rounded-lg py-2 font-semibold ${period === p.id ? 'bg-surface text-brand-700 shadow-sm' : 'text-slate-500'}`}
            >
              {p.label}
            </button>
          ))}
        </div>

        <div className="lg:w-80">
          <MonthPicker
            value={anchor}
            onChange={(key) => setAnchor(period === 'year' ? shiftMonth(key, key > anchor ? 11 : -11) : key)}
          />
          {period !== 'month' && (
            <p className="mt-1 text-center text-xs text-slate-500">
              {period === '3months' ? `Terminando em ${monthLabel(anchor)}` : `Ano de ${anchor.slice(0, 4)}`}
            </p>
          )}
        </div>
      </div>

      <div key={`${period}-${anchor}`} className="animate-fade-in lg:grid lg:grid-cols-12 lg:gap-x-6">
        <ReportSection icon={LuWallet} title="Resumo" description={`Visão geral ${periodNoun}.`} className="lg:col-span-12">
          <div className={`${cardClass} lg:grid lg:grid-cols-4 lg:gap-x-6`}>
            <div className="grid grid-cols-3 gap-3 lg:contents">
              <Stat label="Entradas" value={income} tone="income" />
              <Stat label="Despesas" value={expense} tone="expense" />
              <Stat label={`Saldo ${periodNoun}`} value={income - expense} tone="balance" />
            </div>
            {expenseDelta && (
              <p className={`mt-3 text-xs lg:col-span-3 lg:col-start-1 lg:row-start-2 ${expenseDelta.up ? 'text-red-600' : 'text-green-600'}`}>
                Despesas <Trend up={expenseDelta.up} /> {Math.abs(expenseDelta.pct).toFixed(0)}% vs {previousLabel} (
                {formatBRL(previousExpense)})
              </p>
            )}
            <div className="mt-3 border-t border-slate-100 pt-3 lg:col-start-4 lg:row-span-2 lg:row-start-1 lg:mt-0 lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0">
              <Stat
                label={`Saldo contínuo até ${formatMonth(current.to)}`}
                value={totalsLoading ? 0 : endCumulative}
                tone="balance"
                size="lg"
                hint="Soma do saldo de todos os meses"
              />
            </div>
          </div>
        </ReportSection>

        <ReportSection
          icon={LuChartLine}
          title="Evolução do saldo"
          description={period === 'month' ? 'Saldo mensal e contínuo dos últimos 6 meses.' : 'Saldo mensal e contínuo mês a mês.'}
          className="lg:col-span-7"
        >
          <div className={cardClass}>
            {totalsLoading ? (
              <div className="h-40 animate-pulse rounded-2xl bg-slate-100" role="status" aria-label="Carregando" />
            ) : (
              <>
                <BalanceChart data={balanceRows} />
                <table className="mt-3 w-full text-sm">
                  <thead>
                    <tr className="text-left text-xs text-slate-500">
                      <th className="py-1 font-medium">Mês</th>
                      <th className="py-1 text-right font-medium">Saldo do mês</th>
                      <th className="py-1 text-right font-medium">Saldo contínuo</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {balanceRows.map((r) => (
                      <tr key={r.month}>
                        <td className="py-2">{monthLabel(r.month)}</td>
                        <td className={`py-2 text-right font-medium ${r.balance < 0 ? 'text-red-600' : 'text-green-600'}`}>
                          {formatBRL(r.balance)}
                        </td>
                        <td className={`py-2 text-right font-semibold ${r.cumulative < 0 ? 'text-red-600' : 'text-brand-700'}`}>
                          {formatBRL(r.cumulative)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </>
            )}
          </div>
        </ReportSection>

        <ReportSection
          icon={LuChartPie}
          title="Despesas por categoria"
          description={`Onde o dinheiro foi ${periodNoun}.`}
          className="lg:col-span-5"
        >
          {isLoading ? (
            <Skeleton rows={3} />
          ) : categoryRows.length === 0 ? (
            <p className={`${cardClass} text-center text-sm text-slate-500`}>Sem despesas neste período.</p>
          ) : (
            <div className={cardClass}>
              <CategoryPieChart data={categoryRows} />
              <ul className="mt-3 divide-y divide-slate-100 border-t border-slate-100">
                {categoryRows.map((r) => {
                  const d = delta(r.total, previousMap.get(r.key)?.total ?? 0)
                  return (
                    <li key={r.key} className="flex items-center gap-3 py-3">
                      <span className="h-3 w-3 shrink-0 rounded-full" style={{ background: r.color }} aria-hidden />
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-medium">{r.name}</p>
                        <p className="text-xs text-slate-500">
                          {expense ? ((r.total / expense) * 100).toFixed(1) : '0'}% do total
                          {d && (
                            <span className={d.up ? 'text-red-600' : 'text-green-600'}>
                              {' '}· <Trend up={d.up} /> {Math.abs(d.pct).toFixed(0)}%
                            </span>
                          )}
                        </p>
                      </div>
                      <span className="font-semibold">{formatBRL(r.total)}</span>
                    </li>
                  )
                })}
              </ul>
            </div>
          )}
        </ReportSection>

        {totalsByUser && (
          <UserBalanceReport
            byUser={totalsByUser}
            members={members}
            from={current.from}
            to={current.to}
            periodLabel={periodNoun}
            className="lg:col-span-6"
          />
        )}

        {!isLoading && <BusinessReport summary={business} totalExpense={expense} className="lg:col-span-6" />}
      </div>
    </Page>
  )
}

import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import MonthPicker from '../components/MonthPicker'
import Page from '../components/Page'
import TransactionList from '../components/TransactionList'
import { inputClass } from '../components/ui'
import { useCategories } from '../hooks/useCategories'
import { useMembers } from '../hooks/useHousehold'
import { useGenerateRecurring, useTransactions } from '../hooks/useTransactions'
import {
  currentMonthKey,
  firstDayOfMonth,
  formatBRL,
  lastDayOfMonth,
} from '../lib/format'
import type { Kind } from '../lib/types'

export default function Home() {
  const [month, setMonth] = useState(currentMonthKey)
  const [kindFilter, setKindFilter] = useState<Kind | 'all'>('all')
  const [categoryFilter, setCategoryFilter] = useState('')

  const { mutate: generate } = useGenerateRecurring()
  const generated = useRef(false)
  useEffect(() => {
    if (generated.current) return
    generated.current = true
    generate(firstDayOfMonth(currentMonthKey()))
  }, [generate])

  const { data: transactions = [], isLoading, error } = useTransactions(firstDayOfMonth(month), lastDayOfMonth(month))
  const { data: categories = [] } = useCategories()
  const { data: members = [] } = useMembers()
  const memberNames = useMemo(
    () => Object.fromEntries(members.map((m) => [m.user_id, m.display_name])),
    [members],
  )

  const totals = useMemo(() => {
    let income = 0
    let expense = 0
    for (const t of transactions) {
      if (t.kind === 'income') income += Number(t.amount)
      else expense += Number(t.amount)
    }
    return { income, expense, balance: income - expense }
  }, [transactions])

  const filtered = transactions.filter(
    (t) => (kindFilter === 'all' || t.kind === kindFilter) && (!categoryFilter || t.category_id === categoryFilter),
  )

  const card = 'rounded-2xl bg-white p-3 shadow-sm ring-1 ring-slate-200'

  return (
    <Page
      title="Cofrinho"
      action={
        <Link to="/configuracoes" aria-label="Configurações" className="text-2xl">
          ⚙️
        </Link>
      }
    >
      <MonthPicker value={month} onChange={setMonth} />

      <div className="mt-4 grid grid-cols-3 gap-2">
        <div className={card}>
          <p className="text-xs text-slate-500">Entradas</p>
          <p className="text-sm font-bold text-green-600">{formatBRL(totals.income)}</p>
        </div>
        <div className={card}>
          <p className="text-xs text-slate-500">Despesas</p>
          <p className="text-sm font-bold text-red-600">{formatBRL(totals.expense)}</p>
        </div>
        <div className={card}>
          <p className="text-xs text-slate-500">Saldo</p>
          <p className={`text-sm font-bold ${totals.balance < 0 ? 'text-red-600' : 'text-brand-700'}`}>
            {formatBRL(totals.balance)}
          </p>
        </div>
      </div>

      <div className="mt-4 flex gap-2">
        <select
          className={`${inputClass} !py-2 text-sm`}
          aria-label="Filtrar por tipo"
          value={kindFilter}
          onChange={(e) => {
            setKindFilter(e.target.value as Kind | 'all')
            setCategoryFilter('')
          }}
        >
          <option value="all">Todos os tipos</option>
          <option value="income">Entradas</option>
          <option value="expense">Despesas</option>
        </select>
        <select
          className={`${inputClass} !py-2 text-sm`}
          aria-label="Filtrar por categoria"
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
        >
          <option value="">Todas as categorias</option>
          {categories
            .filter((c) => kindFilter === 'all' || c.kind === kindFilter)
            .map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
        </select>
      </div>

      <div className="mt-4">
        {error ? (
          <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">Não foi possível carregar os lançamentos.</p>
        ) : isLoading ? (
          <p className="py-10 text-center text-slate-500">Carregando…</p>
        ) : (
          <TransactionList transactions={filtered} memberNames={memberNames} />
        )}
      </div>
    </Page>
  )
}

import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { LuSettings } from 'react-icons/lu'
import ActiveEnvelopes from '../components/ActiveEnvelopes'
import MonthPicker from '../components/MonthPicker'
import Page from '../components/Page'
import Skeleton from '../components/Skeleton'
import SpreadsheetView from '../components/SpreadsheetView'
import TransactionList from '../components/TransactionList'
import { inputClass } from '../components/ui'
import { useCategories } from '../hooks/useCategories'
import { useMember, useMembers } from '../hooks/useHousehold'
import { useGenerateRecurring, useMonthlyTotals, useMonthlyTotalsByUser, useTransactions } from '../hooks/useTransactions'
import { cumulativeUntil } from '../lib/balance'
import {
  currentMonthKey,
  firstDayOfMonth,
  formatBRL,
  formatMonth,
  lastDayOfMonth,
} from '../lib/format'
import type { Kind } from '../lib/types'

type View = 'list' | 'sheet'
const VIEW_KEY = 'cofrinho:home-view'

export default function Home() {
  const [month, setMonth] = useState(currentMonthKey)
  const [view, setView] = useState<View>(() => (localStorage.getItem(VIEW_KEY) === 'sheet' ? 'sheet' : 'list'))
  const [kindFilter, setKindFilter] = useState<Kind | 'all'>('all')
  const [categoryFilter, setCategoryFilter] = useState('')
  const [userFilter, setUserFilter] = useState('')

  function changeView(next: View) {
    setView(next)
    localStorage.setItem(VIEW_KEY, next)
  }

  const { mutate: generate } = useGenerateRecurring()
  const generated = useRef(false)
  useEffect(() => {
    if (generated.current) return
    generated.current = true
    generate(firstDayOfMonth(currentMonthKey()))
  }, [generate])

  const { data: transactions = [], isLoading, error } = useTransactions(firstDayOfMonth(month), lastDayOfMonth(month))
  const { data: categories = [] } = useCategories()
  const { data: member } = useMember()
  const { data: members = [] } = useMembers()
  const memberNames = useMemo(
    () => Object.fromEntries(members.map((m) => [m.user_id, m.display_name])),
    [members],
  )

  const { data: monthlyTotals, isLoading: totalsLoading } = useMonthlyTotals()
  const { data: totalsByUser } = useMonthlyTotalsByUser()
  const cumulative = useMemo(
    () => cumulativeUntil((userFilter ? totalsByUser?.[userFilter] : monthlyTotals) ?? {}, month),
    [userFilter, totalsByUser, monthlyTotals, month],
  )

  const byUser = useMemo(
    () => (userFilter ? transactions.filter((t) => t.created_by === userFilter) : transactions),
    [transactions, userFilter],
  )

  const totals = useMemo(() => {
    let income = 0
    let expense = 0
    for (const t of byUser) {
      if (t.kind === 'income') income += Number(t.amount)
      else expense += Number(t.amount)
    }
    return { income, expense, balance: income - expense }
  }, [byUser])

  const filtered = byUser.filter(
    (t) => (kindFilter === 'all' || t.kind === kindFilter) && (!categoryFilter || t.category_id === categoryFilter),
  )

  const card = 'rounded-2xl bg-surface p-3 shadow-sm ring-1 ring-slate-200'

  return (
    <Page
      wide={view === 'sheet'}
      title={member?.display_name ? `Olá, ${member.display_name}!` : 'Cofrinho'}
      action={
        <Link to="/configuracoes" aria-label="Configurações" className="text-2xl text-slate-500">
          <LuSettings aria-hidden />
        </Link>
      }
    >
      <MonthPicker value={month} onChange={setMonth} />

      <ActiveEnvelopes />

      <div className="mt-4 grid grid-cols-3 gap-2">
        <div className={card}>
          <p className="text-xs text-slate-500">Entradas</p>
          <p key={totals.income} className="animate-fade-in text-sm font-bold text-green-600">{formatBRL(totals.income)}</p>
        </div>
        <div className={card}>
          <p className="text-xs text-slate-500">Despesas</p>
          <p key={totals.expense} className="animate-fade-in text-sm font-bold text-red-600">{formatBRL(totals.expense)}</p>
        </div>
        <div className={card}>
          <p className="text-xs text-slate-500">Saldo do mês</p>
          <p key={totals.balance} className={`animate-fade-in text-sm font-bold ${totals.balance < 0 ? 'text-red-600' : 'text-brand-700'}`}>
            {formatBRL(totals.balance)}
          </p>
        </div>
      </div>

      <div className={`${card} mt-2 flex items-center justify-between`}>
        <div>
          <p className="text-xs text-slate-500">Saldo contínuo</p>
          <p className="text-[11px] text-slate-400">Soma do saldo de todos os meses até {formatMonth(month)}</p>
        </div>
        <p
          key={totalsLoading ? 'loading' : cumulative}
          className={`animate-fade-in text-base font-bold ${cumulative < 0 ? 'text-red-600' : 'text-brand-700'}`}
        >
          {totalsLoading ? '…' : formatBRL(cumulative)}
        </p>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2">
        <select
          className={`${inputClass} col-span-2 !py-2 text-sm`}
          aria-label="Filtrar por pessoa"
          value={userFilter}
          onChange={(e) => setUserFilter(e.target.value)}
        >
          <option value="">Todas as pessoas</option>
          {members.map((m) => (
            <option key={m.user_id} value={m.user_id}>{m.display_name}</option>
          ))}
        </select>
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
        <div className="mb-3 hidden justify-end lg:flex" role="group" aria-label="Modo de visualização">
          <div className="flex rounded-xl bg-slate-200 p-1 text-sm font-semibold">
            {(['list', 'sheet'] as const).map((v) => (
              <button
                key={v}
                type="button"
                aria-pressed={view === v}
                onClick={() => changeView(v)}
                className={`rounded-lg px-4 py-1.5 ${view === v ? 'bg-surface text-brand-700 shadow-sm' : 'text-slate-500'}`}
              >
                {v === 'list' ? 'Lista' : 'Planilha'}
              </button>
            ))}
          </div>
        </div>
        {error ? (
          <p role="alert" className="animate-fade-in rounded-lg bg-red-50 p-3 text-sm text-red-700">Não foi possível carregar os lançamentos.</p>
        ) : isLoading ? (
          <Skeleton rows={5} />
        ) : view === 'sheet' ? (
          <>
            <div className="lg:hidden">
              <TransactionList transactions={filtered} memberNames={memberNames} />
            </div>
            <div className="hidden lg:block">
              <SpreadsheetView transactions={filtered} memberNames={memberNames} />
            </div>
          </>
        ) : (
          <TransactionList transactions={filtered} memberNames={memberNames} />
        )}
      </div>
    </Page>
  )
}

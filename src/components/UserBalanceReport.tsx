import { useMemo } from 'react'
import { LuUser, LuUsers } from 'react-icons/lu'
import { UNKNOWN_USER, type MonthlyTotalsByUser } from '../hooks/useTransactions'
import { buildBalanceRows } from '../lib/balance'
import { formatBRL, formatMonth } from '../lib/format'
import type { Member } from '../lib/types'
import { ReportSection, Stat } from './ReportSection'
import { cardClass } from './ui'

interface Props {
  byUser: MonthlyTotalsByUser
  members: Member[]
  from: string
  to: string
  periodLabel: string
  className?: string
}

export default function UserBalanceReport({ byUser, members, from, to, periodLabel, className }: Props) {
  const users = useMemo(() => {
    const names = new Map(members.map((m) => [m.user_id, m.display_name]))
    const ids = members.map((m) => m.user_id)
    if (byUser[UNKNOWN_USER]) ids.push(UNKNOWN_USER)
    return ids.map((id) => {
      const rows = buildBalanceRows(byUser[id] ?? {}, from, to)
      return {
        id,
        name: names.get(id) ?? 'Sem autor',
        income: rows.reduce((s, r) => s + r.income, 0),
        expense: rows.reduce((s, r) => s + r.expense, 0),
        balance: rows.reduce((s, r) => s + r.balance, 0),
        cumulative: rows[rows.length - 1]?.cumulative ?? 0,
      }
    })
  }, [byUser, members, from, to])

  return (
    <ReportSection
      icon={LuUsers}
      title="Saldo por pessoa"
      className={className}
      description={`Lançamentos feitos por cada pessoa. O saldo contínuo soma todos os meses até ${formatMonth(to)}.`}
    >
      <ul className="space-y-3">
        {users.map((u) => (
          <li key={u.id} className={cardClass}>
            <p className="mb-3 flex items-center gap-2 font-semibold">
              <LuUser aria-hidden className="text-slate-400" /> {u.name}
            </p>
            <div className="grid grid-cols-2 gap-3">
              <Stat
                label={`Saldo ${periodLabel}`}
                value={u.balance}
                tone="balance"
                size="lg"
                hint={`${formatBRL(u.income)} entradas · ${formatBRL(u.expense)} despesas`}
              />
              <Stat label="Saldo contínuo" value={u.cumulative} tone="balance" size="lg" />
            </div>
          </li>
        ))}
      </ul>
    </ReportSection>
  )
}

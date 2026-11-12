import { Link } from 'react-router-dom'
import { formatBRL, formatDayHeading } from '../lib/format'
import type { Transaction } from '../lib/types'

interface Props {
  transactions: Transaction[]
  memberNames: Record<string, string>
}

export default function TransactionList({ transactions, memberNames }: Props) {
  if (transactions.length === 0) {
    return <p className="py-10 text-center text-slate-500">Nenhum lançamento neste período.</p>
  }

  const groups = new Map<string, Transaction[]>()
  for (const t of transactions) {
    const list = groups.get(t.date) ?? []
    list.push(t)
    groups.set(t.date, list)
  }

  return (
    <div className="space-y-4">
      {[...groups.entries()].map(([date, items]) => (
        <section key={date}>
          <h3 className="mb-1 px-1 text-sm font-medium text-slate-500">{formatDayHeading(date)}</h3>
          <ul className="divide-y divide-slate-100 overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200">
            {items.map((t) => (
              <li key={t.id}>
                <Link to={`/lancar/${t.id}`} className="flex items-center gap-3 px-4 py-3 active:bg-slate-50">
                  <span
                    className="h-3 w-3 shrink-0 rounded-full"
                    style={{ background: t.categories?.color ?? '#94a3b8' }}
                    aria-hidden
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">
                      {t.description}
                      {t.recurring_rule_id && (
                        <span className="ml-1.5 align-middle text-xs text-slate-400" title="Conta fixa">
                          🔁
                        </span>
                      )}
                    </p>
                    <p className="truncate text-xs text-slate-500">
                      {t.categories?.name ?? 'Sem categoria'}
                      {t.created_by && memberNames[t.created_by] ? ` · ${memberNames[t.created_by]}` : ''}
                    </p>
                  </div>
                  <span className={`shrink-0 font-semibold ${t.kind === 'income' ? 'text-green-600' : 'text-red-600'}`}>
                    {t.kind === 'income' ? '+' : '-'} {formatBRL(t.amount)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}

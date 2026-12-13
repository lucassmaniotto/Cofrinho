import { Link } from 'react-router-dom'
import { LuPiggyBank } from 'react-icons/lu'
import { useCurrentBalance, useEnvelopeSpent, useEnvelopes } from '../hooks/useEnvelopes'
import { envelopeProgress, savingMessage, savingProgress, totalsBy } from '../lib/envelopes'
import { formatBRL, today } from '../lib/format'
import { EnvelopeBar } from './EnvelopeProgress'
import { SavingBar } from './SavingProgress'
import { cardClass } from './ui'

const textColor = { normal: 'text-slate-600', warning: 'font-medium text-amber-600', over: 'font-medium text-red-600' }
const savingTextColor = { normal: 'text-slate-600', behind: 'font-medium text-amber-600', done: 'font-medium text-green-600' }

/** Aviso na tela inicial das caixinhas cujo período inclui hoje. */
export default function ActiveEnvelopes() {
  const { data: envelopes = [] } = useEnvelopes()
  const { data: spentRows = [] } = useEnvelopeSpent()
  const balance = useCurrentBalance() ?? 0

  const now = today()
  const active = envelopes.filter((e) => !e.archived && e.start_date <= now && now <= e.end_date)
  if (active.length === 0) return null

  const spentById = totalsBy(spentRows, (r) => r.envelope_id!)

  return (
    <section aria-label="Caixinhas ativas" className="mt-4 space-y-2">
      {active.map((e) => {
        const saving = e.kind === 'saving'
        const spending = saving ? null : envelopeProgress(e, spentById.get(e.id) ?? 0, now)
        const goal = saving ? savingProgress(e, balance, now) : null
        return (
          <Link
            key={e.id}
            to={`/caixinhas/${e.id}`}
            className={`${cardClass} animate-fade-in block space-y-2 !p-3 transition-colors active:bg-slate-100`}
          >
            <p className="flex items-center gap-2 text-sm">
              <LuPiggyBank className="shrink-0" style={{ color: e.color ?? '#64748b' }} aria-hidden />
              <span className="truncate font-semibold">{e.name}</span>
              <span className="ml-auto shrink-0 text-xs text-slate-500">{saving ? 'meta ativa' : 'caixinha ativa'}</span>
            </p>
            {goal ? (
              <>
                <SavingBar progress={goal} label={`Meta da caixinha ${e.name}`} />
                <p className={`text-xs ${savingTextColor[goal.level]}`}>
                  {savingMessage(goal)}
                  {goal.perMonth !== null && ` · ${formatBRL(goal.perMonth)} por mês`}
                </p>
              </>
            ) : (
              spending && (
                <>
                  <EnvelopeBar progress={spending} label={`Uso da caixinha ${e.name}`} />
                  <p className={`text-xs ${textColor[spending.level]}`}>
                    {spending.level === 'over'
                      ? `Passou ${formatBRL(spending.overBy)} do limite`
                      : `Restam ${formatBRL(spending.remaining)}`}
                    {spending.perDay !== null && ` · ${formatBRL(spending.perDay)} por dia`}
                  </p>
                </>
              )
            )}
          </Link>
        )
      })}
    </section>
  )
}

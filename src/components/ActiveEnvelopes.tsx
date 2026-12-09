import { Link } from 'react-router-dom'
import { LuPiggyBank } from 'react-icons/lu'
import { useEnvelopeSpent, useEnvelopes } from '../hooks/useEnvelopes'
import { envelopeProgress, totalsBy } from '../lib/envelopes'
import { formatBRL, today } from '../lib/format'
import { EnvelopeBar } from './EnvelopeProgress'
import { cardClass } from './ui'

const textColor = { normal: 'text-slate-600', warning: 'font-medium text-amber-600', over: 'font-medium text-red-600' }

/** Aviso na tela inicial das caixinhas cujo período inclui hoje. */
export default function ActiveEnvelopes() {
  const { data: envelopes = [] } = useEnvelopes()
  const { data: spentRows = [] } = useEnvelopeSpent()

  const now = today()
  const active = envelopes.filter((e) => !e.archived && e.start_date <= now && now <= e.end_date)
  if (active.length === 0) return null

  const spentById = totalsBy(spentRows, (r) => r.envelope_id!)

  return (
    <section aria-label="Caixinhas ativas" className="mt-4 space-y-2">
      {active.map((e) => {
        const progress = envelopeProgress(e, spentById.get(e.id) ?? 0, now)
        return (
          <Link
            key={e.id}
            to={`/caixinhas/${e.id}`}
            className={`${cardClass} animate-fade-in block space-y-2 !p-3 transition-colors active:bg-slate-100`}
          >
            <p className="flex items-center gap-2 text-sm">
              <LuPiggyBank className="shrink-0" style={{ color: e.color ?? '#64748b' }} aria-hidden />
              <span className="truncate font-semibold">{e.name}</span>
              <span className="ml-auto shrink-0 text-xs text-slate-500">caixinha ativa</span>
            </p>
            <EnvelopeBar progress={progress} label={`Uso da caixinha ${e.name}`} />
            <p className={`text-xs ${textColor[progress.level]}`}>
              {progress.level === 'over'
                ? `Passou ${formatBRL(progress.overBy)} do limite`
                : `Restam ${formatBRL(progress.remaining)}`}
              {progress.perDay !== null && ` · ${formatBRL(progress.perDay)} por dia`}
            </p>
          </Link>
        )
      })}
    </section>
  )
}

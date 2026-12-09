import { Link } from 'react-router-dom'
import { LuPlus } from 'react-icons/lu'
import { EnvelopeBar, EnvelopeStats } from '../components/EnvelopeProgress'
import Page from '../components/Page'
import Skeleton from '../components/Skeleton'
import { cardClass, primaryButton } from '../components/ui'
import { useEnvelopeSpent, useEnvelopes } from '../hooks/useEnvelopes'
import { envelopeProgress, totalsBy } from '../lib/envelopes'
import { today } from '../lib/format'
import type { Envelope } from '../lib/types'

export default function Envelopes() {
  const { data: envelopes = [], isLoading, error } = useEnvelopes()
  const { data: spentRows = [] } = useEnvelopeSpent()

  const now = today()
  const spentById = totalsBy(spentRows, (r) => r.envelope_id!)
  const isEnded = (e: Envelope) => e.end_date < now
  const groups = [
    { title: 'Ativas', items: envelopes.filter((e) => !e.archived && !isEnded(e)) },
    { title: 'Encerradas', items: envelopes.filter((e) => !e.archived && isEnded(e)) },
    { title: 'Arquivadas', items: envelopes.filter((e) => e.archived) },
  ]

  return (
    <Page
      title="Caixinhas"
      action={
        <Link to="/caixinhas/nova" className={`${primaryButton} flex !w-auto items-center gap-1 !px-4 !py-2 text-sm`}>
          <LuPlus aria-hidden /> Nova
        </Link>
      }
    >
      <p className="mb-4 text-sm text-slate-500">
        Caixinhas agrupam despesas com um limite e um período. Os gastos continuam nos saldos e relatórios normais; ao chegar perto do limite, a barra muda de cor, mas nada é bloqueado.
      </p>
      {error ? (
        <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">Não foi possível carregar as caixinhas.</p>
      ) : isLoading ? (
        <Skeleton rows={3} />
      ) : envelopes.length === 0 ? (
        <p className="animate-fade-in py-10 text-center text-slate-500">Nenhuma caixinha criada.</p>
      ) : (
        groups
          .filter((g) => g.items.length > 0)
          .map((g) => (
            <section key={g.title} className="mb-6">
              <h2 className="mb-2 px-1 text-sm font-medium text-slate-500">{g.title}</h2>
              <ul className="space-y-3">
                {g.items.map((e, i) => {
                  const progress = envelopeProgress(e, spentById.get(e.id) ?? 0, now)
                  return (
                    <li key={e.id} style={{ animationDelay: `${Math.min(i, 8) * 40}ms` }} className="animate-fade-up">
                      <Link
                        to={`/caixinhas/${e.id}`}
                        className={`${cardClass} block space-y-2 transition-colors active:bg-slate-100 ${e.archived ? 'opacity-60' : ''}`}
                      >
                        <p className="flex items-center gap-2 font-semibold">
                          <span className="h-3 w-3 shrink-0 rounded-full" style={{ background: e.color ?? '#94a3b8' }} aria-hidden />
                          <span className="truncate">{e.name}</span>
                        </p>
                        <EnvelopeBar progress={progress} label={`Uso da caixinha ${e.name}`} />
                        <EnvelopeStats progress={progress} limit={e.limit_amount} startDate={e.start_date} endDate={e.end_date} />
                      </Link>
                    </li>
                  )
                })}
              </ul>
            </section>
          ))
      )}
    </Page>
  )
}

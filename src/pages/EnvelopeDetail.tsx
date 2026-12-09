import { useMemo } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import CategoryChart, { type CategoryTotal } from '../components/CategoryChart'
import { EnvelopeBar, EnvelopeStats } from '../components/EnvelopeProgress'
import Page from '../components/Page'
import Skeleton from '../components/Skeleton'
import TransactionList from '../components/TransactionList'
import { cardClass, dangerButton, errorMessage, secondaryButton } from '../components/ui'
import { useArchiveEnvelope, useDeleteEnvelope, useEnvelopeTransactions, useEnvelopes } from '../hooks/useEnvelopes'
import { useMembers } from '../hooks/useHousehold'
import { useToast } from '../hooks/useToast'
import { envelopeProgress } from '../lib/envelopes'
import { formatBRL, today } from '../lib/format'

export default function EnvelopeDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const toast = useToast()
  const { data: envelopes, isLoading } = useEnvelopes()
  const { data: transactions = [], isLoading: loadingTx, error } = useEnvelopeTransactions(id)
  const { data: members = [] } = useMembers()
  const archive = useArchiveEnvelope()
  const remove = useDeleteEnvelope()
  const envelope = envelopes?.find((e) => e.id === id)

  const memberNames = useMemo(() => Object.fromEntries(members.map((m) => [m.user_id, m.display_name])), [members])

  const { spent, byCategory, byPerson } = useMemo(() => {
    const categories = new Map<string, CategoryTotal>()
    const people = new Map<string, number>()
    let total = 0
    for (const t of transactions) {
      if (t.kind !== 'expense') continue
      const value = Number(t.amount)
      total += value
      const key = t.category_id ?? 'none'
      const entry = categories.get(key) ?? {
        key,
        name: t.categories?.name ?? 'Sem categoria',
        color: t.categories?.color ?? '#94a3b8',
        total: 0,
      }
      entry.total += value
      categories.set(key, entry)
      const person = t.created_by ? (memberNames[t.created_by] ?? 'Outro') : 'Outro'
      people.set(person, (people.get(person) ?? 0) + value)
    }
    return {
      spent: total,
      byCategory: [...categories.values()].sort((a, b) => b.total - a.total),
      byPerson: [...people.entries()].sort((a, b) => b[1] - a[1]),
    }
  }, [transactions, memberNames])

  if (isLoading) return <Page title="Caixinha"><Skeleton rows={4} /></Page>
  if (!envelope) {
    return (
      <Page title="Caixinha" action={<Link to="/caixinhas" className="text-sm text-brand-700 underline">Voltar</Link>}>
        <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">Caixinha não encontrada.</p>
      </Page>
    )
  }

  const progress = envelopeProgress(envelope, spent, today())

  async function toggleArchive() {
    try {
      await archive.mutateAsync({ id: envelope!.id, archived: !envelope!.archived })
      toast.show(envelope!.archived ? 'Caixinha desarquivada.' : 'Caixinha arquivada.', 'info')
    } catch (err) {
      toast.show(errorMessage(err), 'info')
    }
  }

  async function onDelete() {
    if (!confirm(`Apagar a caixinha "${envelope!.name}"? Os lançamentos permanecem, só perdem a caixinha.`)) return
    try {
      await remove.mutateAsync(envelope!.id)
      toast.show('Caixinha apagada.', 'info')
      navigate('/caixinhas', { replace: true })
    } catch (err) {
      toast.show(errorMessage(err), 'info')
    }
  }

  return (
    <Page
      title={envelope.name}
      action={<Link to="/caixinhas" className="text-sm text-brand-700 underline">Voltar</Link>}
    >
      <section className={`${cardClass} space-y-2`}>
        <EnvelopeBar progress={progress} label={`Uso da caixinha ${envelope.name}`} />
        <EnvelopeStats progress={progress} limit={envelope.limit_amount} startDate={envelope.start_date} endDate={envelope.end_date} />
        {envelope.archived && <p className="text-xs text-slate-500">Arquivada</p>}
      </section>

      {error ? (
        <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">Não foi possível carregar os lançamentos.</p>
      ) : loadingTx ? (
        <div className="mt-4"><Skeleton rows={4} /></div>
      ) : (
        <>
          {byCategory.length > 0 && (
            <section className={`${cardClass} mt-4`}>
              <h2 className="mb-2 font-semibold">Gasto por categoria</h2>
              <CategoryChart data={byCategory} />
            </section>
          )}

          {byPerson.length > 0 && (
            <section className={`${cardClass} mt-4`}>
              <h2 className="mb-2 font-semibold">Gasto por pessoa</h2>
              <ul className="divide-y divide-slate-100 text-sm">
                {byPerson.map(([name, total]) => (
                  <li key={name} className="flex justify-between py-2">
                    <span>{name}</span>
                    <span className="font-semibold">{formatBRL(total)}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <h2 className="mb-2 mt-6 font-semibold">Lançamentos</h2>
          <TransactionList transactions={transactions} memberNames={memberNames} />
        </>
      )}

      <div className="mt-6 flex gap-2">
        <Link to={`/caixinhas/${envelope.id}/editar`} className={`${secondaryButton} flex-1 text-center`}>Editar</Link>
        <button className={`${secondaryButton} flex-1`} onClick={toggleArchive} disabled={archive.isPending}>
          {envelope.archived ? 'Desarquivar' : 'Arquivar'}
        </button>
        <button className={dangerButton} onClick={onDelete} disabled={remove.isPending}>Apagar</button>
      </div>
    </Page>
  )
}

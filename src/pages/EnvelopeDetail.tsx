import { useMemo } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import CategoryChart, { type CategoryTotal } from '../components/CategoryChart'
import { EnvelopeBar, EnvelopeStats } from '../components/EnvelopeProgress'
import Page from '../components/Page'
import { SavingBar, SavingStats } from '../components/SavingProgress'
import Skeleton from '../components/Skeleton'
import TransactionList from '../components/TransactionList'
import { cardClass, dangerButton, errorMessage, secondaryButton } from '../components/ui'
import {
  useArchiveEnvelope,
  useCurrentBalance,
  useDeleteEnvelope,
  useEnvelopeTransactions,
  useEnvelopes,
} from '../hooks/useEnvelopes'
import { useMembers } from '../hooks/useHousehold'
import { useToast } from '../hooks/useToast'
import { envelopeProgress, savingProgress } from '../lib/envelopes'
import { formatBRL, today } from '../lib/format'
import type { Envelope } from '../lib/types'

function BackLink() {
  return <Link to="/caixinhas" className="text-sm text-brand-700 underline">Voltar</Link>
}

function EnvelopeActions({ envelope, deleteMessage }: { envelope: Envelope; deleteMessage: string }) {
  const navigate = useNavigate()
  const toast = useToast()
  const archive = useArchiveEnvelope()
  const remove = useDeleteEnvelope()

  async function toggleArchive() {
    try {
      await archive.mutateAsync({ id: envelope.id, archived: !envelope.archived })
      toast.show(envelope.archived ? 'Caixinha desarquivada.' : 'Caixinha arquivada.', 'info')
    } catch (err) {
      toast.show(errorMessage(err), 'info')
    }
  }

  async function onDelete() {
    if (!confirm(deleteMessage)) return
    try {
      await remove.mutateAsync(envelope.id)
      toast.show('Caixinha apagada.', 'info')
      navigate('/caixinhas', { replace: true })
    } catch (err) {
      toast.show(errorMessage(err), 'info')
    }
  }

  return (
    <div className="mt-6 flex gap-2">
      <Link to={`/caixinhas/${envelope.id}/editar`} className={`${secondaryButton} flex-1 text-center`}>Editar</Link>
      <button className={`${secondaryButton} flex-1`} onClick={toggleArchive} disabled={archive.isPending}>
        {envelope.archived ? 'Desarquivar' : 'Arquivar'}
      </button>
      <button className={dangerButton} onClick={onDelete} disabled={remove.isPending}>Apagar</button>
    </div>
  )
}

function SavingDetail({ envelope }: { envelope: Envelope }) {
  const balance = useCurrentBalance()
  const progress = savingProgress(envelope, balance ?? 0, today())

  return (
    <Page title={envelope.name} action={<BackLink />}>
      <section className={`${cardClass} space-y-2`}>
        <SavingBar progress={progress} label={`Meta da caixinha ${envelope.name}`} />
        <SavingStats progress={progress} target={envelope.limit_amount} startDate={envelope.start_date} endDate={envelope.end_date} />
        {envelope.archived && <p className="text-xs text-slate-500">Arquivada</p>}
      </section>

      <p className="mt-4 text-sm text-slate-500">
        O valor guardado é o seu saldo contínuo atual{balance !== undefined && ` (${formatBRL(balance)})`}, limitado à meta. Ele muda sozinho conforme você lança entradas e despesas.
      </p>

      <EnvelopeActions envelope={envelope} deleteMessage={`Apagar a meta "${envelope.name}"?`} />
    </Page>
  )
}

function SpendingDetail({ envelope }: { envelope: Envelope }) {
  const { data: transactions = [], isLoading: loadingTx, error } = useEnvelopeTransactions(envelope.id)
  const { data: members = [] } = useMembers()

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

  const progress = envelopeProgress(envelope, spent, today())

  return (
    <Page title={envelope.name} action={<BackLink />}>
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

      <EnvelopeActions
        envelope={envelope}
        deleteMessage={`Apagar a caixinha "${envelope.name}"? Os lançamentos permanecem, só perdem a caixinha.`}
      />
    </Page>
  )
}

export default function EnvelopeDetail() {
  const { id } = useParams()
  const { data: envelopes, isLoading } = useEnvelopes()
  const envelope = envelopes?.find((e) => e.id === id)

  if (isLoading) return <Page title="Caixinha"><Skeleton rows={4} /></Page>
  if (!envelope) {
    return (
      <Page title="Caixinha" action={<BackLink />}>
        <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">Caixinha não encontrada.</p>
      </Page>
    )
  }
  return envelope.kind === 'saving' ? <SavingDetail envelope={envelope} /> : <SpendingDetail envelope={envelope} />
}

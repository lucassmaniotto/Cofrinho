import { useState, type FormEvent } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import DateInput from '../components/DateInput'
import Page from '../components/Page'
import Skeleton from '../components/Skeleton'
import { cardClass, errorMessage, inputClass, labelClass, primaryButton, secondaryButton } from '../components/ui'
import { useEnvelopes, useSaveEnvelope } from '../hooks/useEnvelopes'
import { useToast } from '../hooks/useToast'
import { envelopeProgress, savingProgress } from '../lib/envelopes'
import { DEFAULT_COLORS, formatBRL, parseAmount, sanitizeAmountInput, today } from '../lib/format'
import type { Envelope, EnvelopeKind } from '../lib/types'

const KINDS: { value: EnvelopeKind; title: string; hint: string }[] = [
  { value: 'spending', title: 'Controlar um gasto', hint: 'Defina quanto pode gastar em um período.' },
  { value: 'saving', title: 'Juntar dinheiro', hint: 'Defina uma meta e o prazo para guardar.' },
]

/** Estimativa ao vivo para o usuário enxergar o que o valor e o período significam na prática. */
function SummaryHint({ saving, limit, startDate, endDate }: { saving: boolean; limit: string; startDate: string; endDate: string }) {
  const value = parseAmount(limit)
  if (!(value > 0) || !startDate || !endDate || endDate < startDate) return null
  const input = { limit_amount: value, start_date: startDate, end_date: endDate }

  if (saving) {
    const { perMonth, perWeek } = savingProgress(input, 0, startDate)
    if (perMonth === null || perWeek === null) return null
    return (
      <p className="rounded-lg bg-slate-50 p-3 text-sm text-slate-600">
        Para chegar lá, guarde cerca de <strong>{formatBRL(perMonth)} por mês</strong> ({formatBRL(perWeek)} por semana).
      </p>
    )
  }

  const { perDay } = envelopeProgress(input, 0, startDate)
  if (perDay === null) return null
  return (
    <p className="rounded-lg bg-slate-50 p-3 text-sm text-slate-600">
      Isso dá cerca de <strong>{formatBRL(perDay)} por dia</strong> para gastar no período.
    </p>
  )
}

function Form({ initial }: { initial?: Envelope }) {
  const navigate = useNavigate()
  const save = useSaveEnvelope()
  const toast = useToast()
  const [kind, setKind] = useState<EnvelopeKind>(initial?.kind ?? 'spending')
  const [name, setName] = useState(initial?.name ?? '')
  const [limit, setLimit] = useState(initial ? String(initial.limit_amount).replace('.', ',') : '')
  const [startDate, setStartDate] = useState(initial?.start_date ?? today())
  const [endDate, setEndDate] = useState(initial?.end_date ?? '')
  const [color, setColor] = useState(initial?.color ?? DEFAULT_COLORS[0])
  const [error, setError] = useState('')
  const saving = kind === 'saving'

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setError('')
    const value = parseAmount(limit)
    if (!name.trim()) return setError('Informe um nome.')
    if (!(value > 0)) return setError(saving ? 'Informe uma meta maior que zero.' : 'Informe um limite maior que zero.')
    if (!startDate || !endDate) return setError(saving ? 'Informe o início e o prazo.' : 'Informe o início e o fim.')
    if (endDate < startDate) return setError(saving ? 'O prazo não pode ser antes do início.' : 'O fim não pode ser antes do início.')
    try {
      await save.mutateAsync({
        id: initial?.id,
        input: { name: name.trim(), kind, limit_amount: value, start_date: startDate, end_date: endDate, color },
      })
      toast.show(
        `Caixinha ${initial ? 'atualizada' : 'criada'} com ${saving ? 'meta' : 'limite'} de ${formatBRL(value)}.`,
        'info',
      )
      navigate(initial ? `/caixinhas/${initial.id}` : '/caixinhas', { replace: true })
    } catch (err) {
      setError(errorMessage(err))
    }
  }

  return (
    <form onSubmit={onSubmit} className={`${cardClass} animate-fade-up space-y-4`}>
      {!initial && (
        <fieldset>
          <legend className={labelClass}>Para que serve?</legend>
          <div className="grid grid-cols-2 gap-2">
            {KINDS.map((k) => (
              <button
                key={k.value}
                type="button"
                aria-pressed={kind === k.value}
                onClick={() => setKind(k.value)}
                className={`rounded-xl border p-3 text-left transition-colors ${
                  kind === k.value ? 'border-brand-600 bg-brand-50 ring-1 ring-brand-600' : 'border-slate-200'
                }`}
              >
                <span className="block text-sm font-semibold">{k.title}</span>
                <span className="block text-xs text-slate-500">{k.hint}</span>
              </button>
            ))}
          </div>
        </fieldset>
      )}
      <div>
        <label className={labelClass} htmlFor="e-name">Nome</label>
        <input
          id="e-name"
          className={inputClass}
          placeholder={saving ? 'Ex.: Reserva de emergência' : 'Ex.: Viagem Floripa'}
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      </div>
      <div>
        <label className={labelClass} htmlFor="e-limit">{saving ? 'Quanto quero guardar' : 'Quanto posso gastar'}</label>
        <input
          id="e-limit"
          inputMode="decimal"
          placeholder="0,00"
          className={inputClass}
          value={limit}
          onChange={(e) => setLimit(sanitizeAmountInput(e.target.value))}
        />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className={labelClass} htmlFor="e-start">Início</label>
          <DateInput id="e-start" required value={startDate} onChange={setStartDate} />
        </div>
        <div>
          <label className={labelClass} htmlFor="e-end">{saving ? 'Prazo' : 'Fim'}</label>
          <DateInput id="e-end" required value={endDate} onChange={setEndDate} />
        </div>
      </div>
      <SummaryHint saving={saving} limit={limit} startDate={startDate} endDate={endDate} />
      <div>
        <label className={labelClass} htmlFor="e-color">Cor</label>
        <input id="e-color" type="color" className="h-10 w-16 rounded-lg border-0 bg-transparent p-0" value={color} onChange={(e) => setColor(e.target.value)} />
      </div>

      {error && <p role="alert" className="animate-fade-up rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}

      <div className="flex gap-2">
        <button type="button" className={`${secondaryButton} flex-1`} onClick={() => navigate(-1)}>Cancelar</button>
        <button type="submit" className={`${primaryButton} flex-1`} disabled={save.isPending}>
          {save.isPending ? 'Salvando…' : 'Salvar'}
        </button>
      </div>
    </form>
  )
}

export default function EnvelopeForm() {
  const { id } = useParams()
  const { data: envelopes, isLoading } = useEnvelopes()
  const initial = id ? envelopes?.find((e) => e.id === id) : undefined

  return (
    <Page title={id ? 'Editar caixinha' : 'Nova caixinha'}>
      {id && isLoading ? (
        <Skeleton rows={4} />
      ) : id && !initial ? (
        <p role="alert" className="animate-fade-in rounded-lg bg-red-50 p-3 text-sm text-red-700">Caixinha não encontrada.</p>
      ) : (
        <Form key={initial?.id ?? 'new'} initial={initial} />
      )}
    </Page>
  )
}

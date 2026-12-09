import { useState, type FormEvent } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import DateInput from '../components/DateInput'
import Page from '../components/Page'
import Skeleton from '../components/Skeleton'
import { cardClass, errorMessage, inputClass, labelClass, primaryButton, secondaryButton } from '../components/ui'
import { useEnvelopes, useSaveEnvelope } from '../hooks/useEnvelopes'
import { useToast } from '../hooks/useToast'
import { DEFAULT_COLORS, formatBRL, parseAmount, sanitizeAmountInput, today } from '../lib/format'
import type { Envelope } from '../lib/types'

function Form({ initial }: { initial?: Envelope }) {
  const navigate = useNavigate()
  const save = useSaveEnvelope()
  const toast = useToast()
  const [name, setName] = useState(initial?.name ?? '')
  const [limit, setLimit] = useState(initial ? String(initial.limit_amount).replace('.', ',') : '')
  const [startDate, setStartDate] = useState(initial?.start_date ?? today())
  const [endDate, setEndDate] = useState(initial?.end_date ?? '')
  const [color, setColor] = useState(initial?.color ?? DEFAULT_COLORS[0])
  const [error, setError] = useState('')

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setError('')
    const value = parseAmount(limit)
    if (!name.trim()) return setError('Informe um nome.')
    if (!(value > 0)) return setError('Informe um limite maior que zero.')
    if (!startDate || !endDate) return setError('Informe o início e o fim.')
    if (endDate < startDate) return setError('O fim não pode ser antes do início.')
    try {
      await save.mutateAsync({
        id: initial?.id,
        input: { name: name.trim(), limit_amount: value, start_date: startDate, end_date: endDate, color },
      })
      toast.show(`Caixinha ${initial ? 'atualizada' : 'criada'} com limite de ${formatBRL(value)}.`, 'info')
      navigate(initial ? `/caixinhas/${initial.id}` : '/caixinhas', { replace: true })
    } catch (err) {
      setError(errorMessage(err))
    }
  }

  return (
    <form onSubmit={onSubmit} className={`${cardClass} animate-fade-up space-y-4`}>
      <div>
        <label className={labelClass} htmlFor="e-name">Nome</label>
        <input id="e-name" className={inputClass} placeholder="Ex.: Viagem Floripa" value={name} onChange={(e) => setName(e.target.value)} />
      </div>
      <div>
        <label className={labelClass} htmlFor="e-limit">Limite</label>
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
          <label className={labelClass} htmlFor="e-end">Fim</label>
          <DateInput id="e-end" required value={endDate} onChange={setEndDate} />
        </div>
      </div>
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

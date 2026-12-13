import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { useCategories } from '../hooks/useCategories'
import { useEnvelopes } from '../hooks/useEnvelopes'
import {
  useDeleteTransaction,
  useMostUsedCategories,
  useSaveTransaction,
} from '../hooks/useTransactions'
import { useToast } from '../hooks/useToast'
import { envelopeForDate } from '../lib/envelopes'
import { formatBRL, parseAmount, sanitizeAmountInput, today } from '../lib/format'
import type { Kind, Transaction } from '../lib/types'
import DateInput from './DateInput'
import { dangerButton, errorMessage, inputClass, labelClass, primaryButton } from './ui'
import BusinessCheckbox from './BusinessCheckbox'

export default function TransactionForm({ initial }: { initial?: Transaction }) {
  const navigate = useNavigate()
  const { data: categories = [] } = useCategories()
  const { data: mostUsed } = useMostUsedCategories()
  const { data: allEnvelopes = [] } = useEnvelopes()
  const save = useSaveTransaction()
  const remove = useDeleteTransaction()
  const toast = useToast()

  const [kind, setKind] = useState<Kind>(initial?.kind ?? 'expense')
  const [amount, setAmount] = useState(initial ? String(initial.amount).replace('.', ',') : '')
  const [categoryChoice, setCategoryChoice] = useState<string | null | undefined>(initial ? initial.category_id : undefined)
  const [date, setDate] = useState(initial?.date ?? today())
  const [envelopeChoice, setEnvelopeChoice] = useState<string | null | undefined>(initial ? initial.envelope_id : undefined)
  const [description, setDescription] = useState(initial?.description ?? '')
  const [isBusiness, setIsBusiness] = useState(initial?.is_business ?? false)
  const [error, setError] = useState('')
  const amountRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    amountRef.current?.focus()
  }, [])

  const options = categories.filter((c) => c.kind === kind)

  // Enquanto o usuário não escolher, vale a categoria mais usada do tipo.
  const preferred = mostUsed?.[kind]
  const categoryId =
    categoryChoice !== undefined
      ? categoryChoice
      : preferred && options.some((c) => c.id === preferred)
        ? preferred
        : null

  // Metas de economia não recebem despesas. Caixinha arquivada continua listada ao editar um lançamento que já pertence a ela.
  const envelopeOptions = allEnvelopes.filter((e) => e.kind === 'spending' && (!e.archived || e.id === initial?.envelope_id))
  const envelopeId =
    kind !== 'expense'
      ? null
      : envelopeChoice !== undefined
        ? envelopeChoice
        : (envelopeForDate(allEnvelopes, date)?.id ?? null)

  function changeKind(next: Kind) {
    setKind(next)
    setCategoryChoice(undefined)
    if (next === 'income') setEnvelopeChoice(undefined)
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setError('')
    const value = parseAmount(amount)
    if (!(value > 0)) return setError('Informe um valor maior que zero.')
    if (!description.trim()) return setError('Informe uma descrição.')
    try {
      await save.mutateAsync({
        id: initial?.id,
        input: { kind, amount: value, category_id: categoryId, date,         description: description.trim(), is_business: isBusiness, envelope_id: envelopeId },
      })
      const label = `${kind === 'income' ? 'Entrada' : 'Despesa'} de ${formatBRL(value)}`
      if (initial) {
        toast.show(`${label} atualizada.`, kind)
        navigate(-1)
      } else {
        toast.show(`${label} lançada: ${description.trim()}`, kind)
        setAmount('')
        setDescription('')
        setIsBusiness(false)
        setEnvelopeChoice(envelopeId)
        amountRef.current?.focus()
      }
    } catch (err) {
      setError(errorMessage(err))
    }
  }

  async function onDelete() {
    if (!initial || !confirm('Apagar este lançamento?')) return
    try {
      await remove.mutateAsync(initial.id)
      toast.show('Lançamento apagado.', 'info')
      navigate(-1)
    } catch (err) {
      setError(errorMessage(err))
    }
  }

  const toggle = (k: Kind, label: string, active: string) => (
    <button
      type="button"
      onClick={() => changeKind(k)}
      className={`flex-1 rounded-lg py-2.5 text-base font-semibold ${kind === k ? active : 'text-slate-500'}`}
    >
      {label}
    </button>
  )

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div className="flex rounded-xl bg-slate-200 p-1">
        {toggle('expense', 'Despesa', 'bg-surface text-red-600 shadow-sm')}
        {toggle('income', 'Entrada', 'bg-surface text-green-600 shadow-sm')}
      </div>

      <div>
        <label className={labelClass} htmlFor="amount">Valor</label>
        <input
          id="amount"
          ref={amountRef}
          className={`${inputClass} text-2xl font-semibold`}
          inputMode="decimal"
          placeholder="0,00"
          value={amount}
          onChange={(e) => setAmount(sanitizeAmountInput(e.target.value))}
        />
      </div>

      <div>
        <label className={labelClass} htmlFor="category">Categoria</label>
        <select
          id="category"
          className={inputClass}
          value={categoryId ?? ''}
          onChange={(e) => setCategoryChoice(e.target.value || null)}
        >
          <option value="">Sem categoria</option>
          {options.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
      </div>

      {kind === 'expense' && envelopeOptions.length > 0 && (
        <div>
          <label className={labelClass} htmlFor="envelope">Caixinha</label>
          <select
            id="envelope"
            className={inputClass}
            value={envelopeId ?? ''}
            onChange={(e) => setEnvelopeChoice(e.target.value || null)}
          >
            <option value="">Nenhuma</option>
            {envelopeOptions.map((e) => (
              <option key={e.id} value={e.id}>{e.archived ? `${e.name} (arquivada)` : e.name}</option>
            ))}
          </select>
        </div>
      )}

      <div>
        <label className={labelClass} htmlFor="date">Data</label>
        <DateInput id="date" value={date} onChange={setDate} required />
      </div>

      <div>
        <label className={labelClass} htmlFor="description">Descrição</label>
        <input
          id="description"
          className={inputClass}
          placeholder={kind === 'income' ? 'Ex.: Salário' : 'Ex.: Supermercado'}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
      </div>

      <BusinessCheckbox id="is-business" checked={isBusiness} onChange={setIsBusiness} />

      {error && <p role="alert" className="animate-fade-up rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}

      <button type="submit" className={primaryButton} disabled={save.isPending}>        {save.isPending ? 'Salvando…' : initial ? 'Salvar alterações' : 'Lançar'}
      </button>
      {initial && (
        <button type="button" className={`${dangerButton} w-full`} onClick={onDelete} disabled={remove.isPending}>
          Apagar lançamento
        </button>
      )}
    </form>
  )
}

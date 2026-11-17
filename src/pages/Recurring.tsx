import { useState, type FormEvent } from 'react'
import BusinessCheckbox from '../components/BusinessCheckbox'
import Page from '../components/Page'
import Skeleton from '../components/Skeleton'
import {
  badgeClass,
  cardClass,
  dangerButton,
  errorMessage,
  inputClass,
  labelClass,
  primaryButton,
  secondaryButton,
} from '../components/ui'
import { useCategories } from '../hooks/useCategories'
import {
  useDeleteRule,
  useRecurringRules,
  useSaveRule,
  useToggleRule,
} from '../hooks/useRecurringRules'
import { useGenerateRecurring } from '../hooks/useTransactions'
import { currentMonthKey, firstDayOfMonth, formatBRL, formatShortDate, parseAmount, sanitizeAmountInput, today } from '../lib/format'
import type { Kind, RecurringRule } from '../lib/types'

function RuleForm({ initial, onClose }: { initial?: RecurringRule; onClose: () => void }) {
  const { data: categories = [] } = useCategories()
  const save = useSaveRule()
  const generate = useGenerateRecurring()
  const [kind, setKind] = useState<Kind>(initial?.kind ?? 'expense')
  const [description, setDescription] = useState(initial?.description ?? '')
  const [amount, setAmount] = useState(initial ? String(initial.amount).replace('.', ',') : '')
  const [day, setDay] = useState(String(initial?.day_of_month ?? Number(today().slice(8))))
  const [categoryId, setCategoryId] = useState(initial?.category_id ?? '')
  const [startDate, setStartDate] = useState(initial?.start_date ?? today())
  const [endDate, setEndDate] = useState(initial?.end_date ?? '')
  const [isBusiness, setIsBusiness] = useState(initial?.is_business ?? false)
  const [error, setError] = useState('')

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setError('')
    const value = parseAmount(amount)
    const dayNum = Number(day)
    if (!description.trim()) return setError('Informe uma descrição.')
    if (!(value > 0)) return setError('Informe um valor maior que zero.')
    if (!Number.isInteger(dayNum) || dayNum < 1 || dayNum > 31) return setError('O dia deve estar entre 1 e 31.')
    if (endDate && endDate < startDate) return setError('O fim não pode ser antes do início.')
    try {
      await save.mutateAsync({
        id: initial?.id,
        input: {
          kind,
          description: description.trim(),
          amount: value,
          day_of_month: dayNum,
          category_id: categoryId || null,
          start_date: startDate,
          end_date: endDate || null,
          is_business: isBusiness,
        },
      })
      await generate.mutateAsync(firstDayOfMonth(currentMonthKey()))
      onClose()
    } catch (err) {
      setError(errorMessage(err))
    }
  }

  return (
    <form onSubmit={onSubmit} className={`${cardClass} animate-fade-up space-y-4`}>
      <h2 className="text-lg font-semibold">{initial ? 'Editar conta fixa' : 'Nova conta fixa'}</h2>

      <div className="flex rounded-xl bg-slate-200 p-1">
        {(['expense', 'income'] as const).map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => {
              setKind(k)
              setCategoryId('')
            }}
            className={`flex-1 rounded-lg py-2 font-semibold ${kind === k ? 'bg-surface shadow-sm' : 'text-slate-500'}`}
          >
            {k === 'expense' ? 'Despesa' : 'Entrada'}
          </button>
        ))}
      </div>

      <div>
        <label className={labelClass} htmlFor="r-desc">Descrição</label>
        <input id="r-desc" className={inputClass} placeholder="Ex.: Aluguel" value={description} onChange={(e) => setDescription(e.target.value)} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className={labelClass} htmlFor="r-amount">Valor</label>
          <input id="r-amount" inputMode="decimal" placeholder="0,00" className={inputClass} value={amount} onChange={(e) => setAmount(sanitizeAmountInput(e.target.value))} />
        </div>
        <div>
          <label className={labelClass} htmlFor="r-day">Dia do mês</label>
          <input id="r-day" inputMode="numeric" className={inputClass} value={day} onChange={(e) => setDay(e.target.value)} />
        </div>
      </div>
      <div>
        <label className={labelClass} htmlFor="r-cat">Categoria</label>
        <select id="r-cat" className={inputClass} value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
          <option value="">Sem categoria</option>
          {categories.filter((c) => c.kind === kind).map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className={labelClass} htmlFor="r-start">Início</label>
          <input id="r-start" type="date" required className={inputClass} value={startDate} onChange={(e) => setStartDate(e.target.value)} />
        </div>
        <div>
          <label className={labelClass} htmlFor="r-end">Fim (opcional)</label>
          <input id="r-end" type="date" className={inputClass} value={endDate} onChange={(e) => setEndDate(e.target.value)} />
        </div>
      </div>

      <BusinessCheckbox id="r-business" checked={isBusiness} onChange={setIsBusiness} />

      {error && <p role="alert" className="animate-fade-up rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}

      <div className="flex gap-2">
        <button type="button" className={`${secondaryButton} flex-1`} onClick={onClose}>Cancelar</button>
        <button type="submit" className={`${primaryButton} flex-1`} disabled={save.isPending}>
          {save.isPending ? 'Salvando…' : 'Salvar'}
        </button>
      </div>
    </form>
  )
}

export default function Recurring() {
  const { data: rules = [], isLoading, error } = useRecurringRules()
  const toggle = useToggleRule()
  const remove = useDeleteRule()
  const [editing, setEditing] = useState<RecurringRule | 'new' | null>(null)

  return (
    <Page
      title="Contas fixas"
      action={
        editing ? undefined : (
          <button className={`${primaryButton} !w-auto !px-4 !py-2 text-sm`} onClick={() => setEditing('new')}>
            + Nova
          </button>
        )
      }
    >
      {editing ? (
        <RuleForm
          key={editing === 'new' ? 'new' : editing.id}
          initial={editing === 'new' ? undefined : editing}
          onClose={() => setEditing(null)}
        />
      ) : (
        <>
          <p className="mb-4 text-sm text-slate-500">
            Todo mês, estas contas são lançadas automaticamente ao abrir o app. Para ajustar o valor de um mês
            específico, edite o lançamento; mudar a regra afeta só os meses ainda não gerados.
          </p>
          {error ? (
            <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">Não foi possível carregar as contas fixas.</p>
          ) : isLoading ? (
            <Skeleton rows={4} />
          ) : rules.length === 0 ? (
            <p className="animate-fade-in py-10 text-center text-slate-500">Nenhuma conta fixa cadastrada.</p>
          ) : (
            <ul className="space-y-3">
              {rules.map((r, i) => (
                <li
                  key={r.id}
                  style={{ animationDelay: `${Math.min(i, 8) * 40}ms` }}
                  className={`${cardClass} animate-fade-up transition-opacity duration-300 ${r.active ? '' : 'opacity-60'}`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate font-semibold">
                        {r.description}
                        {r.is_business && <span className={badgeClass}>CNPJ</span>}
                      </p>
                      <p className="text-xs text-slate-500">
                        Todo dia {r.day_of_month} · {r.categories?.name ?? 'Sem categoria'}
                      </p>
                      <p className="text-xs text-slate-500">
                        Desde {formatShortDate(r.start_date)}
                        {r.end_date ? ` até ${formatShortDate(r.end_date)}` : ''}
                        {r.active ? '' : ' · pausada'}
                      </p>
                    </div>
                    <span className={`shrink-0 font-bold ${r.kind === 'income' ? 'text-green-600' : 'text-red-600'}`}>
                      {formatBRL(r.amount)}
                    </span>
                  </div>
                  <div className="mt-3 flex gap-2 text-sm">
                    <button className={`${secondaryButton} flex-1 !py-2`} onClick={() => setEditing(r)}>Editar</button>
                    <button
                      className={`${secondaryButton} flex-1 !py-2`}
                      disabled={toggle.isPending}
                      onClick={() => toggle.mutate({ id: r.id, active: !r.active })}
                    >
                      {r.active ? 'Pausar' : 'Reativar'}
                    </button>
                    <button
                      className={`${dangerButton} !py-2`}
                      disabled={remove.isPending}
                      onClick={() => {
                        if (confirm('Apagar esta conta fixa? Os lançamentos já gerados permanecem.')) remove.mutate(r.id)
                      }}
                    >
                      Apagar
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </Page>
  )
}

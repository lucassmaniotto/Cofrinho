import { useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { LuPlus, LuTrash2 } from 'react-icons/lu'
import { useCategories } from '../hooks/useCategories'
import { useEnvelopes } from '../hooks/useEnvelopes'
import { useToast } from '../hooks/useToast'
import {
  useDeleteTransaction,
  useMostUsedCategories,
  useSaveTransaction,
  useUpdateTransaction,
  type TransactionInput,
} from '../hooks/useTransactions'
import { envelopeForDate } from '../lib/envelopes'
import { formatBRL, parseAmount, sanitizeAmountInput, today } from '../lib/format'
import type { Category, Envelope, Kind, Transaction } from '../lib/types'
import { errorMessage } from './ui'

const cellClass =
  'w-full rounded bg-transparent px-2 py-1.5 text-sm outline-none focus:bg-surface focus:ring-2 focus:ring-inset focus:ring-brand-600 disabled:text-slate-400'
const headClass = 'sticky top-0 z-10 bg-slate-100 px-2 py-2 text-left text-xs font-semibold uppercase text-slate-500'

const formatAmountInput = (amount: number | string) => Number(amount).toFixed(2).replace('.', ',')

/** Mostra o valor escolhido enquanto a gravação não termina, para a célula não piscar o valor antigo. */
function usePending<T>(value: T, commit: (next: T) => Promise<void>) {
  const [pending, setPending] = useState<T | null>(null)
  const change = async (next: T) => {
    setPending(next)
    try {
      await commit(next)
    } finally {
      setPending(null)
    }
  }
  return [pending ?? value, change] as const
}

interface InputCellProps {
  value: string
  onCommit: (next: string) => Promise<void>
  label: string
  type?: 'text' | 'date'
  inputMode?: 'decimal'
  sanitize?: (raw: string) => string
  className?: string
}

/** O texto só vai para o banco ao sair da célula; Esc descarta. Enquanto edita, recargas da lista não sobrescrevem. */
function InputCell({ value, onCommit, label, type = 'text', inputMode, sanitize, className = '' }: InputCellProps) {
  const [draft, setDraft] = useState<string | null>(null)
  const cancelled = useRef(false)

  async function commit() {
    const next = draft
    if (cancelled.current) {
      cancelled.current = false
      setDraft(null)
      return
    }
    if (next === null || next === value) return setDraft(null)
    try {
      await onCommit(next)
    } finally {
      setDraft(null)
    }
  }

  return (
    <input
      type={type}
      aria-label={label}
      inputMode={inputMode}
      className={`${cellClass} ${className}`}
      value={draft ?? value}
      onChange={(e) => setDraft(sanitize ? sanitize(e.target.value) : e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          cancelled.current = true
          e.currentTarget.blur()
        }
      }}
    />
  )
}

function SelectCell({
  value,
  onCommit,
  label,
  disabled,
  children,
}: {
  value: string
  onCommit: (next: string) => Promise<void>
  label: string
  disabled?: boolean
  children: ReactNode
}) {
  const [shown, change] = usePending(value, onCommit)
  return (
    <select aria-label={label} className={cellClass} value={shown} disabled={disabled} onChange={(e) => change(e.target.value)}>
      {children}
    </select>
  )
}

function CheckCell({ value, onCommit, label }: { value: boolean; onCommit: (next: boolean) => Promise<void>; label: string }) {
  const [shown, change] = usePending(value, onCommit)
  return (
    <input
      type="checkbox"
      aria-label={label}
      className="h-4 w-4 accent-brand-700"
      checked={shown}
      onChange={(e) => change(e.target.checked)}
    />
  )
}

const kindOptions = (
  <>
    <option value="expense">Despesa</option>
    <option value="income">Entrada</option>
  </>
)

function categoryOptions(categories: Category[], kind: Kind) {
  return (
    <>
      <option value="">Sem categoria</option>
      {categories
        .filter((c) => c.kind === kind)
        .map((c) => (
          <option key={c.id} value={c.id}>{c.name}</option>
        ))}
    </>
  )
}

function envelopeOptions(envelopes: Envelope[], currentId: string | null) {
  return (
    <>
      <option value="">Nenhuma</option>
      {envelopes
        .filter((e) => e.kind === 'spending' && (!e.archived || e.id === currentId))
        .map((e) => (
          <option key={e.id} value={e.id}>{e.archived ? `${e.name} (arquivada)` : e.name}</option>
        ))}
    </>
  )
}

interface RowProps {
  categories: Category[]
  envelopes: Envelope[]
}

function SheetRow({ t, categories, envelopes, author }: RowProps & { t: Transaction; author: string }) {
  const update = useUpdateTransaction()
  const remove = useDeleteTransaction()
  const toast = useToast()

  async function patch(changes: Partial<TransactionInput>) {
    try {
      await update.mutateAsync({ id: t.id, patch: changes })
    } catch (err) {
      toast.show(errorMessage(err), 'info')
    }
  }

  async function changeAmount(text: string) {
    const amount = parseAmount(text)
    if (!(amount > 0)) return toast.show('Informe um valor maior que zero.', 'info')
    if (amount !== Number(t.amount)) await patch({ amount })
  }

  async function changeDescription(text: string) {
    if (!text.trim()) return toast.show('Informe uma descrição.', 'info')
    await patch({ description: text.trim() })
  }

  async function changeDate(iso: string) {
    if (!iso) return toast.show('Informe uma data válida.', 'info')
    await patch({ date: iso })
  }

  async function changeKind(kind: string) {
    const next = kind as Kind
    // Categorias são por tipo e caixinha só vale para despesa.
    await patch({ kind: next, category_id: null, ...(next === 'income' ? { envelope_id: null } : {}) })
  }

  async function onDelete() {
    if (!confirm(`Apagar "${t.description}"?`)) return
    try {
      await remove.mutateAsync(t.id)
      toast.show('Lançamento apagado.', 'info')
    } catch (err) {
      toast.show(errorMessage(err), 'info')
    }
  }

  return (
    <tr className="border-t border-slate-100 hover:bg-slate-50">
      <td className="px-1">
        <InputCell type="date" label="Data" value={t.date} onCommit={changeDate} />
      </td>
      <td className="px-1">
        <SelectCell label="Tipo" value={t.kind} onCommit={changeKind}>{kindOptions}</SelectCell>
      </td>
      <td className="px-1">
        <InputCell label="Descrição" value={t.description} onCommit={changeDescription} />
      </td>
      <td className="px-1">
        <SelectCell label="Categoria" value={t.category_id ?? ''} onCommit={(v) => patch({ category_id: v || null })}>
          {categoryOptions(categories, t.kind)}
        </SelectCell>
      </td>
      <td className="px-1">
        <SelectCell
          label="Caixinha"
          value={t.envelope_id ?? ''}
          disabled={t.kind === 'income'}
          onCommit={(v) => patch({ envelope_id: v || null })}
        >
          {envelopeOptions(envelopes, t.envelope_id)}
        </SelectCell>
      </td>
      <td className="px-1">
        <InputCell
          label="Valor"
          inputMode="decimal"
          sanitize={sanitizeAmountInput}
          className={`text-right font-semibold ${t.kind === 'income' ? 'text-green-600' : 'text-red-600'}`}
          value={formatAmountInput(t.amount)}
          onCommit={changeAmount}
        />
      </td>
      <td className="px-1 text-center">
        <CheckCell label="CNPJ" value={t.is_business} onCommit={(v) => patch({ is_business: v })} />
      </td>
      <td className="truncate px-2 text-xs text-slate-500" title={author}>{author}</td>
      <td className="px-1 text-center">
        <button
          type="button"
          aria-label="Apagar lançamento"
          title="Apagar"
          className="rounded p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
          disabled={remove.isPending}
          onClick={onDelete}
        >
          <LuTrash2 aria-hidden />
        </button>
      </td>
    </tr>
  )
}

function NewRow({ categories, envelopes }: RowProps) {
  const save = useSaveTransaction()
  const { data: mostUsed } = useMostUsedCategories()
  const toast = useToast()
  const descriptionRef = useRef<HTMLInputElement>(null)

  const [kind, setKind] = useState<Kind>('expense')
  const [date, setDate] = useState(today)
  const [description, setDescription] = useState('')
  const [categoryChoice, setCategoryChoice] = useState<string | null | undefined>(undefined)
  const [envelopeChoice, setEnvelopeChoice] = useState<string | null | undefined>(undefined)
  const [amount, setAmount] = useState('')
  const [isBusiness, setIsBusiness] = useState(false)

  const preferred = mostUsed?.[kind]
  const categoryId =
    categoryChoice !== undefined
      ? categoryChoice
      : preferred && categories.some((c) => c.kind === kind && c.id === preferred)
        ? preferred
        : null
  const envelopeId =
    kind !== 'expense' ? null : envelopeChoice !== undefined ? envelopeChoice : (envelopeForDate(envelopes, date)?.id ?? null)

  async function submit() {
    const value = parseAmount(amount)
    if (!date) return toast.show('Informe uma data válida.', 'info')
    if (!description.trim()) return toast.show('Informe uma descrição.', 'info')
    if (!(value > 0)) return toast.show('Informe um valor maior que zero.', 'info')
    try {
      await save.mutateAsync({
        input: {
          kind,
          amount: value,
          category_id: categoryId,
          envelope_id: envelopeId,
          date,
          description: description.trim(),
          is_business: isBusiness,
        },
      })
      toast.show(`${kind === 'income' ? 'Entrada' : 'Despesa'} de ${formatBRL(value)} lançada: ${description.trim()}`, kind)
      setDescription('')
      setAmount('')
      setIsBusiness(false)
      setEnvelopeChoice(envelopeId)
      descriptionRef.current?.focus()
    } catch (err) {
      toast.show(errorMessage(err), 'info')
    }
  }

  function onKeyDown(e: KeyboardEvent<HTMLTableRowElement>) {
    if (e.key !== 'Enter' || !(e.target instanceof HTMLInputElement) || e.target.type === 'checkbox') return
    e.preventDefault()
    void submit()
  }

  return (
    <tr className="border-t border-slate-200 bg-brand-50/40" onKeyDown={onKeyDown}>
      <td className="px-1">
        <input type="date" aria-label="Nova data" className={cellClass} value={date} onChange={(e) => setDate(e.target.value)} />
      </td>
      <td className="px-1">
        <select
          aria-label="Novo tipo"
          className={cellClass}
          value={kind}
          onChange={(e) => {
            setKind(e.target.value as Kind)
            setCategoryChoice(undefined)
            setEnvelopeChoice(undefined)
          }}
        >
          {kindOptions}
        </select>
      </td>
      <td className="px-1">
        <input
          ref={descriptionRef}
          aria-label="Nova descrição"
          placeholder="Nova descrição"
          className={cellClass}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
      </td>
      <td className="px-1">
        <select
          aria-label="Nova categoria"
          className={cellClass}
          value={categoryId ?? ''}
          onChange={(e) => setCategoryChoice(e.target.value || null)}
        >
          {categoryOptions(categories, kind)}
        </select>
      </td>
      <td className="px-1">
        <select
          aria-label="Nova caixinha"
          className={cellClass}
          value={envelopeId ?? ''}
          disabled={kind === 'income'}
          onChange={(e) => setEnvelopeChoice(e.target.value || null)}
        >
          {envelopeOptions(envelopes, null)}
        </select>
      </td>
      <td className="px-1">
        <input
          aria-label="Novo valor"
          placeholder="0,00"
          inputMode="decimal"
          className={`${cellClass} text-right font-semibold`}
          value={amount}
          onChange={(e) => setAmount(sanitizeAmountInput(e.target.value))}
        />
      </td>
      <td className="px-1 text-center">
        <input
          type="checkbox"
          aria-label="Novo CNPJ"
          className="h-4 w-4 accent-brand-700"
          checked={isBusiness}
          onChange={(e) => setIsBusiness(e.target.checked)}
        />
      </td>
      <td className="px-2 text-xs text-slate-400">Você</td>
      <td className="px-1 text-center">
        <button
          type="button"
          aria-label="Adicionar lançamento"
          title="Adicionar (Enter)"
          className="rounded bg-brand-700 p-1.5 text-white active:bg-brand-600 disabled:opacity-50"
          disabled={save.isPending}
          onClick={() => void submit()}
        >
          <LuPlus aria-hidden />
        </button>
      </td>
    </tr>
  )
}

interface Props {
  transactions: Transaction[]
  memberNames: Record<string, string>
}

export default function SpreadsheetView({ transactions, memberNames }: Props) {
  const { data: categories = [] } = useCategories()
  const { data: envelopes = [] } = useEnvelopes()

  let income = 0
  let expense = 0
  for (const t of transactions) {
    if (t.kind === 'income') income += Number(t.amount)
    else expense += Number(t.amount)
  }

  // Enter desce para a mesma coluna da linha de baixo, como numa planilha.
  function onKeyDown(e: KeyboardEvent<HTMLTableSectionElement>) {
    const el = e.target
    if (e.key !== 'Enter' || !(el instanceof HTMLInputElement) || el.type === 'checkbox') return
    const cell = el.closest('td')
    const next = cell?.parentElement?.nextElementSibling
    e.preventDefault()
    const target = next instanceof HTMLTableRowElement ? next.cells[cell!.cellIndex]?.querySelector<HTMLElement>('input,select') : null
    if (target) target.focus()
    else el.blur()
  }

  return (
    <div className="animate-fade-in overflow-hidden rounded-2xl bg-surface shadow-sm ring-1 ring-slate-200">
      <div className="max-h-[65vh] overflow-auto">
        <table className="w-full min-w-[58rem] table-fixed border-collapse">
          {/* Descrição não tem largura fixa: ocupa todo o espaço que sobra. */}
          <colgroup>
            <col className="w-32" />
            <col className="w-24" />
            <col />
            <col className="w-36" />
            <col className="w-44" />
            <col className="w-28" />
            <col className="w-12" />
            <col className="w-20" />
            <col className="w-10" />
          </colgroup>
          <thead>
            <tr>
              <th className={headClass}>Data</th>
              <th className={headClass}>Tipo</th>
              <th className={headClass}>Descrição</th>
              <th className={headClass}>Categoria</th>
              <th className={headClass}>Caixinha</th>
              <th className={`${headClass} text-right`}>Valor</th>
              <th className={`${headClass} text-center`}>CNPJ</th>
              <th className={headClass}>Por</th>
              <th className={headClass}><span className="sr-only">Ações</span></th>
            </tr>
          </thead>
          <tbody>
            <NewRow categories={categories} envelopes={envelopes} />
          </tbody>
          <tbody onKeyDown={onKeyDown}>
            {transactions.map((t) => (
              <SheetRow
                key={t.id}
                t={t}
                categories={categories}
                envelopes={envelopes}
                author={(t.created_by && memberNames[t.created_by]) || ''}
              />
            ))}
          </tbody>
        </table>
        {transactions.length === 0 && (
          <p className="py-8 text-center text-sm text-slate-500">Nenhum lançamento neste período.</p>
        )}
      </div>
      <div className="flex flex-wrap items-center justify-end gap-x-6 gap-y-1 border-t border-slate-200 bg-slate-50 px-4 py-2 text-sm">
        <span className="mr-auto text-xs text-slate-500">
          {transactions.length} {transactions.length === 1 ? 'lançamento' : 'lançamentos'} · Enter desce, Esc desfaz
        </span>
        <span className="text-slate-500">Entradas <b className="text-green-600">{formatBRL(income)}</b></span>
        <span className="text-slate-500">Despesas <b className="text-red-600">{formatBRL(expense)}</b></span>
        <span className="text-slate-500">
          Saldo <b className={income - expense < 0 ? 'text-red-600' : 'text-brand-700'}>{formatBRL(income - expense)}</b>
        </span>
      </div>
    </div>
  )
}

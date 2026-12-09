import { useState } from 'react'
import { Link } from 'react-router-dom'
import Page from '../components/Page'
import {
  cardClass,
  dangerButton,
  errorMessage,
  inputClass,
  primaryButton,
  secondaryButton,
} from '../components/ui'
import { useAuth } from '../hooks/useAuth'
import { useCategories, useDeleteCategory, useSaveCategory } from '../hooks/useCategories'
import { useTheme, type ThemePreference } from '../hooks/useTheme'
import { useHousehold, useMember, useMembers } from '../hooks/useHousehold'
import { removePushSubscription, usePushNotifications, type PushStatus } from '../hooks/usePushNotifications'
import { LuMonitor, LuMoon, LuSun, LuTrash2 } from 'react-icons/lu'
import { exportTransactionsCsv } from '../lib/csv'
import { DEFAULT_COLORS } from '../lib/format'
import { supabase } from '../lib/supabase'
import type { Category, Kind, Transaction } from '../lib/types'

const THEME_OPTIONS: { id: ThemePreference; label: string; Icon: typeof LuSun }[] = [
  { id: 'system', label: 'Sistema', Icon: LuMonitor },
  { id: 'light', label: 'Claro', Icon: LuSun },
  { id: 'dark', label: 'Escuro', Icon: LuMoon },
]

function CategoryRow({ category }: { category: Category }) {
  const save = useSaveCategory()
  const remove = useDeleteCategory()
  const [name, setName] = useState(category.name)
  const [color, setColor] = useState(category.color ?? DEFAULT_COLORS[0])
  const dirty = name.trim() !== category.name || color !== (category.color ?? DEFAULT_COLORS[0])

  return (
    <li className="flex items-center gap-2 py-2">
      <input type="color" aria-label="Cor" className="h-10 w-10 shrink-0 rounded-lg border-0 bg-transparent p-0" value={color} onChange={(e) => setColor(e.target.value)} />
      <input className={`${inputClass} !py-2`} value={name} onChange={(e) => setName(e.target.value)} />
      {dirty && name.trim() ? (
        <button className={`${primaryButton} !w-auto !px-3 !py-2 text-sm`} disabled={save.isPending} onClick={() => save.mutate({ id: category.id, name: name.trim(), kind: category.kind, color })}>
          Salvar
        </button>
      ) : (
        <button
          className="px-2 text-xl text-slate-400"
          aria-label="Apagar categoria"
          disabled={remove.isPending}
          onClick={() => {
            if (confirm(`Apagar a categoria "${category.name}"? Lançamentos ficarão sem categoria.`)) remove.mutate(category.id)
          }}
        >
          <LuTrash2 aria-hidden />
        </button>
      )}
    </li>
  )
}

function NewCategory({ kind }: { kind: Kind }) {
  const save = useSaveCategory()
  const [name, setName] = useState('')
  const [error, setError] = useState('')

  async function add() {
    if (!name.trim()) return
    setError('')
    try {
      await save.mutateAsync({ name: name.trim(), kind, color: DEFAULT_COLORS[Math.floor(Math.random() * DEFAULT_COLORS.length)] })
      setName('')
    } catch (err) {
      setError(errorMessage(err))
    }
  }

  return (
    <div className="pt-2">
      <div className="flex gap-2">
        <input className={`${inputClass} !py-2`} placeholder="Nova categoria" value={name} onChange={(e) => setName(e.target.value)} />
        <button className={`${secondaryButton} !py-2`} onClick={add} disabled={save.isPending}>Adicionar</button>
      </div>
      {error && <p className="mt-1 text-sm text-red-700">{error}</p>}
    </div>
  )
}

function NotificationsSection() {
  const { status, busy, enable, disable } = usePushNotifications()
  const [error, setError] = useState('')

  if (status === 'unconfigured' || status === 'desktop') return null

  const hint: Partial<Record<PushStatus, string>> = {
    'use-chrome': 'No Android, instale o app pelo Google Chrome: desinstale esta versão, abra o endereço do Cofrinho no Chrome e toque em ⋮ → "Instalar app". Depois ative as notificações aqui.',
    'install-required': 'No iPhone, instale o app: toque em Compartilhar e depois em "Adicionar à Tela de Início". Abra pelo ícone e volte aqui.',
    unsupported: 'Este navegador não suporta notificações. No Android, instale o app pelo Google Chrome.',
    denied: 'As notificações estão bloqueadas para este app. No Android (Chrome): ⋮ → Configurações → Configurações do site → Notificações, e permita este endereço. No iPhone: Ajustes → Notificações → Cofrinho. Depois volte aqui.',
  }

  async function run(action: () => Promise<void>) {
    setError('')
    try {
      await action()
    } catch (err) {
      setError(errorMessage(err))
    }
  }

  return (
    <section className={`${cardClass} mt-4`}>
      <h2 className="font-semibold">Notificações</h2>
      <p className="mb-3 text-sm text-slate-500">Receba um aviso quando o outro membro lançar uma despesa ou entrada.</p>
      {hint[status] ? (
        <p className="text-sm text-slate-500">{hint[status]}</p>
      ) : status === 'on' ? (
        <button className={`${secondaryButton} w-full`} onClick={() => run(disable)} disabled={busy}>Desativar neste aparelho</button>
      ) : (
        <button className={`${primaryButton} w-full`} onClick={() => run(enable)} disabled={busy}>Ativar neste aparelho</button>
      )}
      {error && <p className="mt-2 text-sm text-red-700">{error}</p>}
    </section>
  )
}

export default function Settings() {
  const { signOut, session } = useAuth()
  const { data: member } = useMember()
  const { data: household } = useHousehold(member?.household_id)
  const { data: members = [] } = useMembers()
  const { data: categories = [] } = useCategories()
  const { preference, setPreference } = useTheme()
  const [copied, setCopied] = useState(false)
  const [exporting, setExporting] = useState(false)
  const [exportError, setExportError] = useState('')

  async function copyCode() {
    if (!household) return
    await navigator.clipboard.writeText(household.invite_code)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  async function exportCsv() {
    setExporting(true)
    setExportError('')
    try {
      const { data, error } = await supabase
        .from('transactions')
        .select('*, categories(name, color), envelopes(name, color)')
        .order('date', { ascending: false })
      if (error) throw error
      exportTransactionsCsv(data as Transaction[], Object.fromEntries(members.map((m) => [m.user_id, m.display_name])))
    } catch (err) {
      setExportError(errorMessage(err))
    } finally {
      setExporting(false)
    }
  }

  return (
    <Page title="Configurações" action={<Link to="/" className="text-sm text-brand-700 underline">Voltar</Link>}>
      <section className={cardClass}>
        <h2 className="font-semibold">{household?.name ?? 'Financeiro'}</h2>
        <p className="text-sm text-slate-500">
          Membros: {members.map((m) => m.display_name).join(', ') || '—'} ({members.length}/2)
        </p>
        {household && members.length < 2 && (
          <div className="mt-3">
            <p className="text-sm text-slate-500">Código de convite para o outro membro:</p>
            <div className="mt-1 flex items-center gap-2">
              <code className="flex-1 rounded-lg bg-slate-100 px-3 py-2 text-lg tracking-widest">{household.invite_code}</code>
              <button className={`${secondaryButton} !py-2`} onClick={copyCode}>{copied ? 'Copiado!' : 'Copiar'}</button>
            </div>
          </div>
        )}
      </section>

      <section className={`${cardClass} mt-4`}>
        <h2 className="font-semibold">Aparência</h2>
        <p className="mb-3 text-sm text-slate-500">Escolha o tema do aplicativo.</p>
        <div role="radiogroup" aria-label="Tema" className="flex rounded-xl bg-slate-200 p-1">
          {THEME_OPTIONS.map((o) => (
            <button
              key={o.id}
              type="button"
              role="radio"
              aria-checked={preference === o.id}
              className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg py-2 text-sm font-semibold ${preference === o.id ? 'bg-surface text-brand-700 shadow-sm' : 'text-slate-500'}`}
              onClick={() => setPreference(o.id)}
            >
              <o.Icon aria-hidden /> {o.label}
            </button>
          ))}
        </div>
      </section>

      <NotificationsSection />

      <section className={`${cardClass} mt-4`}>
        <h2 className="font-semibold">Caixinhas</h2>
        <p className="mb-3 text-sm text-slate-500">Agrupe despesas com limite e período, como uma viagem.</p>
        <Link to="/caixinhas" className={`${secondaryButton} block w-full text-center`}>Ver caixinhas</Link>
      </section>

      {(['expense', 'income'] as const).map((kind) => (
        <section key={kind} className={`${cardClass} mt-4`}>
          <h2 className="font-semibold">Categorias de {kind === 'expense' ? 'despesas' : 'entradas'}</h2>
          <ul className="divide-y divide-slate-100">
            {categories.filter((c) => c.kind === kind).map((c) => (
              <CategoryRow key={`${c.id}-${c.name}-${c.color}`} category={c} />
            ))}
          </ul>
          <NewCategory kind={kind} />
        </section>
      ))}

      <section className={`${cardClass} mt-4`}>
        <h2 className="font-semibold">Backup</h2>
        <p className="mb-3 text-sm text-slate-500">Exporte todos os lançamentos em CSV, de preferência todo mês.</p>
        <button className={`${secondaryButton} w-full`} onClick={exportCsv} disabled={exporting}>
          {exporting ? 'Exportando…' : 'Exportar CSV'}
        </button>
        {exportError && <p className="mt-2 text-sm text-red-700">{exportError}</p>}
      </section>

      <section className="mt-4">
        <p className="mb-2 text-center text-xs text-slate-500">Conectado como {session?.user.email}</p>
        <button
          className={`${dangerButton} w-full`}
          onClick={async () => {
            await removePushSubscription().catch(() => {})
            await signOut()
          }}
        >
          Sair
        </button>
      </section>
    </Page>
  )
}

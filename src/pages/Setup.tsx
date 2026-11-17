import { useState, type FormEvent } from 'react'
import { useAuth } from '../hooks/useAuth'
import { useCreateHousehold, useJoinHousehold } from '../hooks/useHousehold'
import {
  errorMessage,
  inputClass,
  labelClass,
  primaryButton,
  secondaryButton,
} from '../components/ui'

export default function Setup() {
  const { signOut } = useAuth()
  const create = useCreateHousehold()
  const join = useJoinHousehold()
  const [mode, setMode] = useState<'create' | 'join'>('create')
  const [displayName, setDisplayName] = useState('')
  const [householdName, setHouseholdName] = useState('Nossa casa')
  const [code, setCode] = useState('')
  const [error, setError] = useState('')

  const busy = create.isPending || join.isPending

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setError('')
    try {
      if (mode === 'create') {
        await create.mutateAsync({ name: householdName.trim(), displayName: displayName.trim() })
      } else {
        await join.mutateAsync({ code: code.trim(), displayName: displayName.trim() })
      }
    } catch (err) {
      setError(errorMessage(err))
    }
  }

  return (
    <main className="safe-top mx-auto flex min-h-screen max-w-sm flex-col justify-center px-6">
      <h1 className="mb-1 text-center text-2xl font-bold text-brand-700">Quase lá!</h1>
      <p className="mb-6 text-center text-slate-500">
        Crie o financeiro de vocês ou entre com o código de convite que o outro membro compartilhou.
      </p>

      <div className="mb-4 flex rounded-xl bg-slate-200 p-1">
        {(['create', 'join'] as const).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => setMode(m)}
            className={`flex-1 rounded-lg py-2 font-semibold ${mode === m ? 'bg-surface text-brand-700 shadow-sm' : 'text-slate-500'}`}
          >
            {m === 'create' ? 'Criar' : 'Entrar com código'}
          </button>
        ))}
      </div>

      <form onSubmit={onSubmit} className="space-y-4">
        <div>
          <label className={labelClass} htmlFor="display">Seu nome</label>
          <input id="display" required className={inputClass} value={displayName} onChange={(e) => setDisplayName(e.target.value)} />
        </div>
        {mode === 'create' ? (
          <div>
            <label className={labelClass} htmlFor="hname">Nome do financeiro</label>
            <input id="hname" required className={inputClass} value={householdName} onChange={(e) => setHouseholdName(e.target.value)} />
          </div>
        ) : (
          <div>
            <label className={labelClass} htmlFor="code">Código de convite</label>
            <input id="code" required className={inputClass} autoCapitalize="none" value={code} onChange={(e) => setCode(e.target.value)} />
          </div>
        )}
        {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        <button type="submit" className={primaryButton} disabled={busy}>
          {busy ? 'Aguarde…' : mode === 'create' ? 'Criar financeiro' : 'Entrar'}
        </button>
      </form>

      <button type="button" className={`${secondaryButton} mt-6`} onClick={signOut}>
        Sair
      </button>
    </main>
  )
}

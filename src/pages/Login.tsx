import { useState, type FormEvent } from 'react'
import { useAuth } from '../hooks/useAuth'
import { errorMessage, inputClass, labelClass, primaryButton } from '../components/ui'

export default function Login() {
  const { signIn, signUp } = useAuth()
  const [mode, setMode] = useState<'login' | 'signup'>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')
  const [busy, setBusy] = useState(false)

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setError('')
    setInfo('')
    setBusy(true)
    try {
      if (mode === 'login') {
        await signIn(email, password)
      } else {
        const { needsConfirmation } = await signUp(email, password)
        if (needsConfirmation) {
          setInfo('Conta criada! Confirme seu e-mail e depois entre.')
          setMode('login')
        }
      }
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="safe-top mx-auto flex min-h-screen max-w-sm flex-col justify-center px-6">
      <img src="/pwa-192x192.png" alt="" className="mx-auto mb-4 h-20 w-20 rounded-2xl" />
      <h1 className="mb-1 text-center text-3xl font-bold text-brand-700">Cofrinho em Dia</h1>
      <p className="mb-8 text-center text-slate-500">Controle financeiro compartilhado</p>

      <form onSubmit={onSubmit} className="space-y-4">
        <div>
          <label className={labelClass} htmlFor="email">E-mail</label>
          <input id="email" type="email" autoComplete="email" required className={inputClass} value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <div>
          <label className={labelClass} htmlFor="password">Senha</label>
          <input
            id="password"
            type="password"
            autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
            minLength={6}
            required
            className={inputClass}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>
        {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        {info && <p className="rounded-lg bg-brand-50 p-3 text-sm text-brand-700">{info}</p>}
        <button type="submit" className={primaryButton} disabled={busy}>
          {busy ? 'Aguarde…' : mode === 'login' ? 'Entrar' : 'Criar conta'}
        </button>
      </form>

      <button
        type="button"
        className="mt-6 text-center text-sm text-brand-700 underline"
        onClick={() => {
          setMode(mode === 'login' ? 'signup' : 'login')
          setError('')
          setInfo('')
        }}
      >
        {mode === 'login' ? 'Ainda não tenho conta' : 'Já tenho conta'}
      </button>
    </main>
  )
}

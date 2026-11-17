import { useState, type FormEvent, type ReactNode } from 'react'
import { useAuth } from '../hooks/useAuth'
import { errorMessage } from '../components/ui'

type Mode = 'login' | 'signup'

const ERRORS: [RegExp, string][] = [
  [/invalid login credentials/i, 'E-mail ou senha incorretos.'],
  [/email not confirmed/i, 'Confirme seu e-mail pelo link que enviamos antes de entrar.'],
  [/already registered|already been registered/i, 'Este e-mail já tem conta. Tente entrar.'],
  [/password should be at least/i, 'A senha precisa ter pelo menos 6 caracteres.'],
  [/rate limit|too many/i, 'Muitas tentativas. Aguarde um pouco e tente de novo.'],
  [/signups? not allowed|signup is disabled/i, 'Novos cadastros estão desativados.'],
  [/failed to fetch|network/i, 'Sem conexão com o servidor. Verifique sua internet.'],
]

function friendlyError(e: unknown) {
  const raw = errorMessage(e)
  return ERRORS.find(([re]) => re.test(raw))?.[1] ?? raw
}

function strength(password: string) {
  let score = 0
  if (password.length >= 6) score++
  if (password.length >= 10) score++
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score++
  if (/\d/.test(password) && /[^A-Za-z0-9]/.test(password)) score++
  return Math.max(password ? 1 : 0, score)
}

const STRENGTH_LABEL = ['', 'fraca', 'razoável', 'boa', 'forte']
const STRENGTH_COLOR = ['bg-slate-200', 'bg-red-500', 'bg-amber-500', 'bg-lime-500', 'bg-green-600']

const iconProps = {
  className: 'h-5 w-5',
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.8,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true,
}

const MailIcon = () => (
  <svg {...iconProps}>
    <rect x="3" y="5" width="18" height="14" rx="3" />
    <path d="m4 8 8 6 8-6" />
  </svg>
)

const LockIcon = () => (
  <svg {...iconProps}>
    <rect x="4" y="10" width="16" height="10" rx="3" />
    <path d="M8 10V7a4 4 0 0 1 8 0v3" />
  </svg>
)

const EyeIcon = ({ off }: { off: boolean }) => (
  <svg {...iconProps}>
    <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
    <circle cx="12" cy="12" r="3" />
    {off && <path d="m4 4 16 16" />}
  </svg>
)

function Field({ id, label, icon, children }: { id: string; label: string; icon: ReactNode; children: ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-slate-700">
        {label}
      </label>
      <div className="relative">
        <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400">{icon}</span>
        {children}
      </div>
    </div>
  )
}

const fieldInput =
  'w-full rounded-xl border border-slate-300 bg-surface py-3 pl-11 pr-12 text-base outline-none transition focus:border-brand-600 focus:ring-2 focus:ring-brand-100'

export default function Login() {
  const { signIn, signUp } = useAuth()
  const [mode, setMode] = useState<Mode>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')
  const [busy, setBusy] = useState(false)

  const isSignup = mode === 'signup'
  const score = strength(password)

  function switchMode(next: Mode) {
    setMode(next)
    setError('')
    setInfo('')
    setConfirm('')
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setError('')
    setInfo('')
    if (isSignup && password !== confirm) return setError('As senhas não são iguais.')
    setBusy(true)
    try {
      if (!isSignup) {
        await signIn(email.trim(), password)
      } else {
        const { needsConfirmation } = await signUp(email.trim(), password)
        if (needsConfirmation) {
          setMode('login')
          setPassword('')
          setConfirm('')
          setInfo('Conta criada! Enviamos um link de confirmação para o seu e-mail. Confirme e depois entre.')
        }
      }
    } catch (err) {
      setError(friendlyError(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="min-h-screen">
      <main className="safe-top mx-auto flex min-h-screen max-w-md flex-col justify-center px-5 py-8">
        <header className="mb-8 text-center">
          <img src="/pwa-192x192.png" alt="" className="mx-auto mb-4 h-20 w-20 rounded-2xl shadow-md ring-1 ring-slate-200" />
          <h1 className="text-3xl font-bold tracking-tight text-brand-700">Cofrinho em Dia</h1>
          <p className="mt-1 text-slate-500">As contas do casal, sempre em dia.</p>
        </header>

        <section className="rounded-3xl bg-surface p-6 shadow-sm ring-1 ring-slate-200">
          <div role="tablist" className="mb-5 grid grid-cols-2 rounded-xl bg-slate-200 p-1">
            {(['login', 'signup'] as const).map((m) => (
              <button
                key={m}
                type="button"
                role="tab"
                aria-selected={mode === m}
                onClick={() => switchMode(m)}
                className={`rounded-lg py-2.5 text-sm font-semibold transition ${
                  mode === m ? 'bg-surface text-brand-700 shadow-sm' : 'text-slate-500'
                }`}
              >
                {m === 'login' ? 'Entrar' : 'Criar conta'}
              </button>
            ))}
          </div>

          <h2 className="text-xl font-bold">{isSignup ? 'Crie sua conta' : 'Bem-vindo de volta'}</h2>
          <p className="mb-5 mt-0.5 text-sm text-slate-500">
            {isSignup ? 'Leva menos de um minuto.' : 'Entre para ver o financeiro de vocês.'}
          </p>

          <form onSubmit={onSubmit} className="space-y-4">
            <Field id="email" label="E-mail" icon={<MailIcon />}>
              <input
                id="email"
                type="email"
                inputMode="email"
                autoComplete="email"
                autoCapitalize="none"
                placeholder="voce@exemplo.com"
                required
                className={fieldInput}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </Field>

            <Field id="password" label="Senha" icon={<LockIcon />}>
              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete={isSignup ? 'new-password' : 'current-password'}
                placeholder={isSignup ? 'Mínimo de 6 caracteres' : 'Sua senha'}
                minLength={6}
                required
                className={fieldInput}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                aria-pressed={showPassword}
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-2 text-slate-500 active:bg-slate-100"
              >
                <EyeIcon off={showPassword} />
              </button>
            </Field>

            {isSignup && (
              <>
                <div aria-live="polite">
                  <div className="flex gap-1">
                    {[1, 2, 3, 4].map((i) => (
                      <span key={i} className={`h-1.5 flex-1 rounded-full ${i <= score ? STRENGTH_COLOR[score] : 'bg-slate-200'}`} />
                    ))}
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    {password ? `Senha ${STRENGTH_LABEL[score]}` : 'Use letras maiúsculas, minúsculas, números e símbolos.'}
                  </p>
                </div>

                <Field id="confirm" label="Confirmar senha" icon={<LockIcon />}>
                  <input
                    id="confirm"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    placeholder="Repita a senha"
                    minLength={6}
                    required
                    className={fieldInput}
                    value={confirm}
                    onChange={(e) => setConfirm(e.target.value)}
                  />
                </Field>
              </>
            )}

            {error && (
              <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">
                {error}
              </p>
            )}
            {info && (
              <p role="status" className="rounded-xl bg-brand-50 p-3 text-sm text-brand-700">
                {info}
              </p>
            )}

            <button
              type="submit"
              disabled={busy}
              className="w-full rounded-xl bg-brand-700 px-4 py-3.5 text-base font-semibold text-white shadow-md shadow-brand-700/30 transition active:scale-[0.99] active:bg-brand-600 disabled:opacity-60"
            >
              {busy ? 'Aguarde…' : isSignup ? 'Criar conta' : 'Entrar'}
            </button>
          </form>

          <p className="mt-5 text-center text-sm text-slate-500">
            {isSignup ? 'Já tem conta?' : 'Ainda não tem conta?'}{' '}
            <button type="button" className="font-semibold text-brand-700 underline" onClick={() => switchMode(isSignup ? 'login' : 'signup')}>
              {isSignup ? 'Entrar' : 'Criar agora'}
            </button>
          </p>
        </section>
      </main>
    </div>
  )
}

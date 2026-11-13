import type { ReactNode } from 'react'
import type { IconType } from 'react-icons'
import { formatBRL } from '../lib/format'

export function ReportSection({
  icon: Icon,
  title,
  description,
  className = '',
  children,
}: {
  icon: IconType
  title: string
  description?: string
  className?: string
  children: ReactNode
}) {
  return (
    <section className={`mt-8 flex flex-col ${className}`}>
      <header className="mb-3 px-1">
        <h2 className="flex items-center gap-2 text-base font-bold text-slate-800">
          <Icon aria-hidden className="text-brand-700" /> {title}
        </h2>
        {description && <p className="mt-0.5 text-xs text-slate-500">{description}</p>}
      </header>
      <div className="flex-1 lg:*:h-full">{children}</div>
    </section>
  )
}

const TONES = {
  income: 'text-green-600',
  expense: 'text-red-600',
  neutral: 'text-slate-800',
} as const

/** Valor monetário com rótulo; `balance` fica vermelho quando negativo. */
export function Stat({
  label,
  value,
  tone,
  size = 'md',
  hint,
}: {
  label: string
  value: number
  tone: keyof typeof TONES | 'balance'
  size?: 'md' | 'lg'
  hint?: string
}) {
  const color = tone === 'balance' ? (value < 0 ? 'text-red-600' : 'text-brand-700') : TONES[tone]
  return (
    <div className="min-w-0">
      <p className="text-xs text-slate-500">{label}</p>
      <p key={value} className={`animate-fade-in truncate font-bold ${size === 'lg' ? 'text-xl' : 'text-sm'} ${color}`}>
        {formatBRL(value)}
      </p>
      {hint && <p className="text-[11px] text-slate-400">{hint}</p>}
    </div>
  )
}

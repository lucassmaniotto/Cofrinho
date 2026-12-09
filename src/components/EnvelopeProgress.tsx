import { formatBRL, formatShortDate } from '../lib/format'
import type { EnvelopeProgress as Progress } from '../lib/envelopes'

const barColor = { normal: 'bg-brand-600', warning: 'bg-amber-500', over: 'bg-red-600' }

export function EnvelopeBar({ progress, label }: { progress: Progress; label: string }) {
  const pct = Math.round(progress.pct)
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.min(pct, 100)}
      aria-valuetext={`${pct}% do limite`}
      className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200"
    >
      <div
        className={`h-full rounded-full transition-all duration-500 ${barColor[progress.level]}`}
        style={{ width: `${Math.min(progress.pct, 100)}%` }}
      />
    </div>
  )
}

export function EnvelopeStats({
  progress,
  limit,
  startDate,
  endDate,
}: {
  progress: Progress
  limit: number | string
  startDate: string
  endDate: string
}) {
  const { status, level, spent, remaining, overBy, perDay } = progress
  const period =
    status === 'upcoming'
      ? `Começa em ${formatShortDate(startDate)}`
      : status === 'ended'
        ? `Encerrada em ${formatShortDate(endDate)}`
        : `Até ${formatShortDate(endDate)}`

  return (
    <div className="space-y-1 text-sm">
      <p className="flex items-baseline justify-between gap-2">
        <span className="font-semibold">{formatBRL(spent)}</span>
        <span className="text-slate-500">de {formatBRL(limit)} ({Math.round(progress.pct)}%)</span>
      </p>
      <p className={level === 'over' ? 'font-medium text-red-600' : level === 'warning' ? 'font-medium text-amber-600' : 'text-slate-600'}>
        {level === 'over' ? `Passou ${formatBRL(overBy)} do limite` : `Restam ${formatBRL(remaining)}`}
      </p>
      <p className="text-xs text-slate-500">
        {period}
        {perDay !== null && ` · ${formatBRL(perDay)} por dia`}
      </p>
    </div>
  )
}

import { formatBRL, formatShortDate } from '../lib/format'
import { savingMessage, type SavingProgress as Progress } from '../lib/envelopes'

const barColor = { normal: 'bg-brand-600', behind: 'bg-amber-500', done: 'bg-green-600' }
const textColor = { normal: 'text-slate-600', behind: 'font-medium text-amber-600', done: 'font-medium text-green-600' }

export function SavingBar({ progress, label }: { progress: Progress; label: string }) {
  const pct = Math.round(progress.pct)
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.min(pct, 100)}
      aria-valuetext={`${pct}% da meta`}
      className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200"
    >
      <div
        className={`h-full rounded-full transition-all duration-500 ${barColor[progress.level]}`}
        style={{ width: `${Math.min(progress.pct, 100)}%` }}
      />
    </div>
  )
}

export function SavingStats({
  progress,
  target,
  startDate,
  endDate,
}: {
  progress: Progress
  target: number | string
  startDate: string
  endDate: string
}) {
  const { status, level, saved, perDay, perWeek, perMonth } = progress
  const period =
    status === 'upcoming'
      ? `Começa em ${formatShortDate(startDate)}`
      : status === 'ended'
        ? `Encerrada em ${formatShortDate(endDate)}`
        : `Até ${formatShortDate(endDate)}`

  return (
    <div className="space-y-1 text-sm">
      <p className="flex items-baseline justify-between gap-2">
        <span className="font-semibold">{formatBRL(saved)}</span>
        <span className="text-slate-500">de {formatBRL(target)} ({Math.round(progress.pct)}%)</span>
      </p>
      <p className={textColor[level]}>{savingMessage(progress)}</p>
      <p className="text-xs text-slate-500">
        {period}
        {perMonth !== null && ` · ${formatBRL(perMonth)} por mês`}
      </p>
      {perDay !== null && perWeek !== null && (
        <p className="text-xs text-slate-500">
          Para chegar lá: {formatBRL(perDay)} por dia ou {formatBRL(perWeek)} por semana
        </p>
      )}
    </div>
  )
}

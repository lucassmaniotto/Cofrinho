import { formatMonth, shiftMonth } from '../lib/format'

export default function MonthPicker({ value, onChange }: { value: string; onChange: (key: string) => void }) {
  const btn = 'h-10 w-10 rounded-full bg-white text-xl text-slate-600 shadow-sm ring-1 ring-slate-200 active:bg-slate-100'
  return (
    <div className="flex items-center justify-between">
      <button type="button" className={btn} aria-label="Mês anterior" onClick={() => onChange(shiftMonth(value, -1))}>
        ‹
      </button>
      <span className="text-lg font-semibold">{formatMonth(value)}</span>
      <button type="button" className={btn} aria-label="Próximo mês" onClick={() => onChange(shiftMonth(value, 1))}>
        ›
      </button>
    </div>
  )
}

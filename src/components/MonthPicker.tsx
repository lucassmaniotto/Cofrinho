import { LuChevronLeft, LuChevronRight } from 'react-icons/lu'
import { formatMonth, shiftMonth } from '../lib/format'

export default function MonthPicker({ value, onChange }: { value: string; onChange: (key: string) => void }) {
  const btn = 'flex h-10 w-10 items-center justify-center rounded-full bg-surface text-xl text-slate-600 shadow-sm ring-1 ring-slate-200 active:bg-slate-100'
  return (
    <div className="flex items-center justify-between">
      <button type="button" className={btn} aria-label="Mês anterior" onClick={() => onChange(shiftMonth(value, -1))}>
        <LuChevronLeft aria-hidden />
      </button>
      <span key={value} className="animate-fade-in text-lg font-semibold">{formatMonth(value)}</span>
      <button type="button" className={btn} aria-label="Próximo mês" onClick={() => onChange(shiftMonth(value, 1))}>
        <LuChevronRight aria-hidden />
      </button>
    </div>
  )
}

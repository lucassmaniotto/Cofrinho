import { useEffect, useRef, useState } from 'react'
import { inputClass } from './ui'

const isoToBR = (iso: string) => {
  const [y, m, d] = iso.split('-')
  return y && m && d ? `${d}/${m}/${y}` : ''
}

function brToISO(text: string): string {
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(text)
  if (!match) return ''
  const [, d, m, y] = match
  const date = new Date(Number(y), Number(m) - 1, Number(d))
  const valid = date.getFullYear() === Number(y) && date.getMonth() === Number(m) - 1 && date.getDate() === Number(d)
  return valid ? `${y}-${m}-${d}` : ''
}

function maskBR(raw: string) {
  const digits = raw.replace(/\D/g, '').slice(0, 8)
  if (digits.length <= 2) return digits
  if (digits.length <= 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`
}

/** Campo de data no formato dd/mm/aaaa. `value` e `onChange` usam ISO (aaaa-mm-dd), ou '' quando vazio/inválido. */
export default function DateInput({
  id,
  value,
  onChange,
  required,
}: {
  id: string
  value: string
  onChange: (iso: string) => void
  required?: boolean
}) {
  const [text, setText] = useState(isoToBR(value))
  const textRef = useRef<HTMLInputElement>(null)
  const pickerRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (value !== brToISO(text)) setText(isoToBR(value))
  }, [value])

  useEffect(() => {
    const el = textRef.current
    if (!el) return
    const incomplete = text !== '' && brToISO(text) === ''
    el.setCustomValidity(incomplete ? 'Informe uma data válida (dd/mm/aaaa).' : '')
  }, [text])

  const handleText = (raw: string) => {
    const masked = maskBR(raw)
    setText(masked)
    onChange(brToISO(masked))
  }

  const openPicker = () => {
    const picker = pickerRef.current
    if (!picker) return
    if (typeof picker.showPicker === 'function') picker.showPicker()
    else picker.click()
  }

  return (
    <div className="relative">
      <input
        ref={textRef}
        id={id}
        type="text"
        inputMode="numeric"
        autoComplete="off"
        placeholder="dd/mm/aaaa"
        maxLength={10}
        required={required}
        className={`${inputClass} pr-12`}
        value={text}
        onChange={(e) => handleText(e.target.value)}
      />
      <button
        type="button"
        aria-label="Abrir calendário"
        onClick={openPicker}
        className="absolute inset-y-0 right-0 flex w-12 items-center justify-center text-slate-500"
      >
        <span aria-hidden="true">📅</span>
      </button>
      <input
        ref={pickerRef}
        type="date"
        tabIndex={-1}
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 right-0 h-0 w-0 opacity-0"
        value={value}
        onChange={(e) => handleText(isoToBR(e.target.value))}
      />
    </div>
  )
}

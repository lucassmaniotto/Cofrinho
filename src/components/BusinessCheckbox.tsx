export default function BusinessCheckbox({
  checked,
  onChange,
  id,
}: {
  checked: boolean
  onChange: (checked: boolean) => void
  id: string
}) {
  return (
    <label
      htmlFor={id}
      className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 transition-colors ${
        checked ? 'border-brand-600 bg-brand-50' : 'border-slate-300 bg-surface'
      }`}
    >
      <input
        id={id}
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="mt-0.5 h-5 w-5 shrink-0 accent-brand-700"
      />
      <span>
        <span className="block font-medium">Relacionado ao CNPJ</span>
        <span className="block text-xs text-slate-500">
          Continua somando no saldo geral e aparece também na seção de relatório do CNPJ.
        </span>
      </span>
    </label>
  )
}

import { LuBriefcaseBusiness } from 'react-icons/lu'
import CategoryChart, { type CategoryTotal } from './CategoryChart'
import { ReportSection, Stat } from './ReportSection'
import { cardClass } from './ui'

export interface BusinessSummary {
  income: number
  expense: number
  count: number
  categories: CategoryTotal[]
}

export default function BusinessReport({
  summary,
  totalExpense,
  className,
}: {
  summary: BusinessSummary
  totalExpense: number
  className?: string
}) {
  const share = totalExpense ? (summary.expense / totalExpense) * 100 : 0

  return (
    <ReportSection
      icon={LuBriefcaseBusiness}
      title="CNPJ"
      className={className}
      description="Lançamentos marcados como CNPJ. Eles também já estão no saldo geral."
    >
      {summary.count === 0 ? (
        <p className={`${cardClass} text-center text-sm text-slate-500`}>
          Nenhum lançamento de CNPJ neste período. Marque “Relacionado ao CNPJ” ao lançar.
        </p>
      ) : (
        <div className={`${cardClass} space-y-4`}>
          <div className="grid grid-cols-3 gap-3">
            <Stat label="Entradas" value={summary.income} tone="income" />
            <Stat label="Despesas" value={summary.expense} tone="expense" />
            <Stat label="Resultado" value={summary.income - summary.expense} tone="balance" />
          </div>
          <p className="text-xs text-slate-500">
            {summary.count} {summary.count === 1 ? 'lançamento' : 'lançamentos'} · {share.toFixed(1)}% das despesas do
            período são do CNPJ.
          </p>
          {summary.categories.length > 0 && (
            <div className="border-t border-slate-100 pt-3">
              <p className="mb-1 text-sm font-semibold text-slate-600">Despesas por categoria</p>
              <CategoryChart data={summary.categories} />
            </div>
          )}
        </div>
      )}
    </ReportSection>
  )
}

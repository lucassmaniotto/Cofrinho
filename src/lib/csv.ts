import type { Transaction } from './types'
import { parseISODate } from './format'

export function exportTransactionsCsv(rows: Transaction[], memberNames: Record<string, string>) {
  const esc = (v: string) => `"${v.replace(/"/g, '""')}"`
  const header = ['Data', 'Tipo', 'Descrição', 'Categoria', 'Caixinha', 'Valor', 'CNPJ', 'Lançado por']
  const lines = rows.map((t) =>
    [
      parseISODate(t.date).toLocaleDateString('pt-BR'),
      t.kind === 'income' ? 'Entrada' : 'Despesa',
      esc(t.description),
      esc(t.categories?.name ?? 'Sem categoria'),
      esc(t.envelopes?.name ?? ''),
      Number(t.amount).toFixed(2).replace('.', ','),
      t.is_business ? 'Sim' : 'Não',
      esc(t.created_by ? (memberNames[t.created_by] ?? '') : ''),
    ].join(';'),
  )
  const csv = '\uFEFF' + [header.join(';'), ...lines].join('\r\n')
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
  const a = document.createElement('a')
  a.href = url
  a.download = `cofrinho-${new Date().toISOString().slice(0, 10)}.csv`
  a.click()
  URL.revokeObjectURL(url)
}

import { Bar, Cell, ComposedChart, Legend, Line, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { BalanceRow } from '../lib/balance'
import { formatBRL } from '../lib/format'

const shortMonth = (key: string) => {
  const [y, m] = key.split('-').map(Number)
  return new Date(y, m - 1, 1).toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '')
}

export default function BalanceChart({ data }: { data: BalanceRow[] }) {
  const chartData = data.map((r) => ({ ...r, label: shortMonth(r.month) }))
  return (
    <div style={{ height: 240 }} className="w-full">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={chartData} margin={{ left: 0, right: 8, top: 8, bottom: 4 }}>
          <XAxis dataKey="label" tick={{ fontSize: 12 }} axisLine={false} tickLine={false} />
          <YAxis hide />
          <ReferenceLine y={0} stroke="var(--color-slate-300)" />
          <Tooltip formatter={(v) => formatBRL(Number(v))} cursor={{ fill: 'var(--color-slate-100)' }} />
          <Legend wrapperStyle={{ fontSize: 12 }} />
          <Bar dataKey="balance" name="Saldo do mês" radius={[4, 4, 0, 0]}>
            {chartData.map((d) => (
              <Cell key={d.month} fill={d.balance < 0 ? '#dc2626' : '#16a34a'} />
            ))}
          </Bar>
          <Line dataKey="cumulative" name="Saldo contínuo" stroke="#0f766e" strokeWidth={2} dot={{ r: 3 }} type="monotone" />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  )
}

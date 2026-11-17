import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts'
import { formatBRL } from '../lib/format'
import type { CategoryTotal } from './CategoryChart'

export default function CategoryPieChart({ data }: { data: CategoryTotal[] }) {
  return (
    <div style={{ height: 240 }} className="w-full">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Tooltip formatter={(v) => formatBRL(Number(v))} />
          <Pie data={data} dataKey="total" nameKey="name" outerRadius="90%" stroke="var(--color-surface)" strokeWidth={2}>
            {data.map((d) => (
              <Cell key={d.key} fill={d.color} />
            ))}
          </Pie>
        </PieChart>
      </ResponsiveContainer>
    </div>
  )
}

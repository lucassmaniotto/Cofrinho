import type { Kind } from './types'

export const DEFAULT_CATEGORIES: { name: string; kind: Kind; color: string }[] = [
  { name: 'Moradia', kind: 'expense', color: '#2563eb' },
  { name: 'Mercado', kind: 'expense', color: '#16a34a' },
  { name: 'Transporte', kind: 'expense', color: '#ca8a04' },
  { name: 'Saúde', kind: 'expense', color: '#db2777' },
  { name: 'Lazer', kind: 'expense', color: '#7c3aed' },
  { name: 'Beleza', kind: 'expense', color: '#ec4899' },
  { name: 'Espiritualidade', kind: 'expense', color: '#8b5cf6' },
  { name: 'Imposto', kind: 'expense', color: '#b91c1c' },
  { name: 'Educação', kind: 'expense', color: '#0891b2' },
  { name: 'Contas', kind: 'expense', color: '#ea580c' },
  { name: 'Outros', kind: 'expense', color: '#64748b' },
  { name: 'Salário', kind: 'income', color: '#0f766e' },
  { name: 'Outras entradas', kind: 'income', color: '#65a30d' },
]

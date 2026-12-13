export type Kind = 'income' | 'expense'

export interface Member {
  user_id: string
  household_id: string
  display_name: string
}

export interface Household {
  id: string
  name: string
  invite_code: string
}

export interface Category {
  id: string
  household_id: string
  name: string
  kind: Kind
  color: string | null
}

export type EnvelopeKind = 'spending' | 'saving'

export interface Envelope {
  id: string
  kind: EnvelopeKind
  household_id: string
  name: string
  limit_amount: number | string
  start_date: string
  end_date: string
  color: string | null
  archived: boolean
}

export interface Transaction {
  id: string
  household_id: string
  category_id: string | null
  envelope_id: string | null
  recurring_rule_id: string | null
  kind: Kind
  description: string
  amount: number | string
  date: string
  is_business: boolean
  created_by: string | null
  created_at: string
  categories: { name: string; color: string | null } | null
  envelopes?: { name: string; color: string | null } | null
}

export interface RecurringRule {
  id: string
  household_id: string
  category_id: string | null
  description: string
  amount: number | string
  kind: Kind
  day_of_month: number
  start_date: string
  end_date: string | null
  active: boolean
  is_business: boolean
  created_by: string | null
  categories: { name: string; color: string | null } | null
}

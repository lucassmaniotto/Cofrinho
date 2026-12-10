import { useEffect } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { MonthlyTotals } from '../lib/balance'
import { supabase } from '../lib/supabase'
import type { Kind, Transaction } from '../lib/types'
import { useAuth } from './useAuth'
import { useMember } from './useHousehold'
import { vapidPublicKey } from './usePushNotifications'

export function useTransactions(from: string, to: string) {
  const { data: member } = useMember()
  return useQuery({
    queryKey: ['transactions', from, to],
    enabled: !!member,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('transactions')
        .select('*, categories(name, color)')
        .gte('date', from)
        .lte('date', to)
        .order('date', { ascending: false })
        .order('created_at', { ascending: false })
      if (error) throw error
      return data as Transaction[]
    },
  })
}

const PAGE_SIZE = 1000

export const UNKNOWN_USER = 'unknown'

export type MonthlyTotalsByUser = Record<string, MonthlyTotals>

function mergeUsers(byUser: MonthlyTotalsByUser): MonthlyTotals {
  const all: MonthlyTotals = {}
  for (const totals of Object.values(byUser)) {
    for (const [month, t] of Object.entries(totals)) {
      const entry = (all[month] ??= { income: 0, expense: 0 })
      entry.income += t.income
      entry.expense += t.expense
    }
  }
  return all
}

/** Entradas e despesas de todo o histórico agrupadas por autor e mês. */
function useMonthlyTotalsQuery<T>(select: (byUser: MonthlyTotalsByUser) => T) {
  const { data: member } = useMember()
  return useQuery({
    queryKey: ['transactions', 'monthly-totals', member?.household_id],
    enabled: !!member,
    select,
    queryFn: async () => {
      const byUser: MonthlyTotalsByUser = {}
      for (let offset = 0; ; offset += PAGE_SIZE) {
        const { data, error } = await supabase
          .from('transactions')
          .select('date, kind, amount, created_by')
          .order('date')
          .order('id')
          .range(offset, offset + PAGE_SIZE - 1)
        if (error) throw error
        for (const row of data as Pick<Transaction, 'date' | 'kind' | 'amount' | 'created_by'>[]) {
          const totals = (byUser[row.created_by ?? UNKNOWN_USER] ??= {})
          const entry = (totals[row.date.slice(0, 7)] ??= { income: 0, expense: 0 })
          entry[row.kind] += Number(row.amount)
        }
        if (data.length < PAGE_SIZE) break
      }
      return byUser
    },
  })
}

/** Saldo de todo o histórico, somando todos os autores, para o saldo contínuo. */
export function useMonthlyTotals() {
  return useMonthlyTotalsQuery(mergeUsers)
}

export function useMonthlyTotalsByUser() {
  return useMonthlyTotalsQuery((byUser) => byUser)
}

export function useTransaction(id: string | undefined) {
  return useQuery({
    queryKey: ['transaction', id],
    enabled: !!id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('transactions')
        .select('*, categories(name, color)')
        .eq('id', id!)
        .single()
      if (error) throw error
      return data as Transaction
    },
  })
}

/** Categoria mais usada por tipo nos últimos lançamentos, para pré-seleção. */
export function useMostUsedCategories() {
  const { data: member } = useMember()
  return useQuery({
    queryKey: ['category-usage', member?.household_id],
    enabled: !!member,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('transactions')
        .select('kind, category_id')
        .not('category_id', 'is', null)
        .order('created_at', { ascending: false })
        .limit(200)
      if (error) throw error
      const counts: Record<Kind, Record<string, number>> = { income: {}, expense: {} }
      for (const row of data as { kind: Kind; category_id: string }[]) {
        counts[row.kind][row.category_id] = (counts[row.kind][row.category_id] ?? 0) + 1
      }
      const best = (kind: Kind) =>
        Object.entries(counts[kind]).sort((a, b) => b[1] - a[1])[0]?.[0] ?? null
      return { income: best('income'), expense: best('expense') } as Record<Kind, string | null>
    },
  })
}

export interface TransactionInput {
  kind: Kind
  amount: number
  category_id: string | null
  envelope_id: string | null
  date: string
  description: string
  is_business: boolean
}

export function useSaveTransaction() {
  const { session } = useAuth()
  const { data: member } = useMember()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, input }: { id?: string; input: TransactionInput }) => {
      if (id) {
        const { error } = await supabase.from('transactions').update(input).eq('id', id)
        if (error) throw error
      } else {
        const { data, error } = await supabase
          .from('transactions')
          .insert({
            ...input,
            household_id: member!.household_id,
            created_by: session!.user.id,
          })
          .select('id')
          .single()
        if (error) throw error
        if (vapidPublicKey) {
          // Avisar o outro membro não pode atrasar nem falhar o lançamento.
          void supabase.functions
            .invoke('notify-transaction', { body: { transaction_id: data.id } })
            .then(({ data: result, error: notifyError }) => {
              if (notifyError) console.error('notify-transaction falhou', notifyError)
              else console.info('notify-transaction', result)
            })
        }
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['transactions'] })
      queryClient.invalidateQueries({ queryKey: ['transaction'] })
    },
  })
}

/** Atualiza só os campos informados; a promise resolve depois de a lista ser recarregada. */
export function useUpdateTransaction() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, patch }: { id: string; patch: Partial<TransactionInput> }) => {
      const { error } = await supabase.from('transactions').update(patch).eq('id', id)
      if (error) throw error
    },
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: ['transactions'] }),
        queryClient.invalidateQueries({ queryKey: ['transaction'] }),
      ]),
  })
}

export function useDeleteTransaction() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('transactions').delete().eq('id', id)
      if (error) throw error
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['transactions'] })
      queryClient.invalidateQueries({ queryKey: ['transaction'] })
    },
  })
}

/** Faz o lançamento de um aparecer na tela do outro sem recarregar. */
export function useRealtimeTransactions() {
  const { data: member } = useMember()
  const queryClient = useQueryClient()
  const householdId = member?.household_id

  useEffect(() => {
    if (!householdId) return
    const channel = supabase
      .channel('transactions-changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'transactions' }, () => {
        queryClient.invalidateQueries({ queryKey: ['transactions'] })
        queryClient.invalidateQueries({ queryKey: ['transaction'] })
      })
      .subscribe()
    return () => {
      supabase.removeChannel(channel)
    }
  }, [householdId, queryClient])
}

export function useGenerateRecurring() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (month: string) => {
      const { error } = await supabase.rpc('generate_recurring', { p_month: month })
      if (error) throw error
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['transactions'] }),
  })
}

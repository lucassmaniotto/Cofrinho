import { useEffect } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '../lib/supabase'
import type { Kind, Transaction } from '../lib/types'
import { useAuth } from './useAuth'
import { useMember } from './useHousehold'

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
  date: string
  description: string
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
        const { error } = await supabase.from('transactions').insert({
          ...input,
          household_id: member!.household_id,
          created_by: session!.user.id,
        })
        if (error) throw error
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['transactions'] })
      queryClient.invalidateQueries({ queryKey: ['transaction'] })
    },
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

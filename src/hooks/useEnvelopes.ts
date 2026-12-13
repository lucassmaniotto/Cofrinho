import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { cumulativeUntil } from '../lib/balance'
import { currentMonthKey } from '../lib/format'
import { supabase } from '../lib/supabase'
import type { SpentRow } from '../lib/envelopes'
import type { Envelope, EnvelopeKind, Transaction } from '../lib/types'
import { useMember } from './useHousehold'
import { useMonthlyTotals } from './useTransactions'

const PAGE_SIZE = 1000

export function useEnvelopes() {
  const { data: member } = useMember()
  return useQuery({
    queryKey: ['envelopes', member?.household_id],
    enabled: !!member,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('envelopes')
        .select('*')
        .order('end_date', { ascending: false })
        .order('name')
      if (error) throw error
      return data as Envelope[]
    },
  })
}

/** Despesas de todas as caixinhas. A key começa com 'transactions' para o realtime e os lançamentos a invalidarem. */
export function useEnvelopeSpent() {
  const { data: member } = useMember()
  return useQuery({
    queryKey: ['transactions', 'envelope-spent', member?.household_id],
    enabled: !!member,
    queryFn: async () => {
      const rows: SpentRow[] = []
      for (let offset = 0; ; offset += PAGE_SIZE) {
        const { data, error } = await supabase
          .from('transactions')
          .select('envelope_id, amount, category_id, created_by, date')
          .eq('kind', 'expense')
          .not('envelope_id', 'is', null)
          .order('date')
          .order('id')
          .range(offset, offset + PAGE_SIZE - 1)
        if (error) throw error
        rows.push(...(data as SpentRow[]))
        if (data.length < PAGE_SIZE) break
      }
      return rows
    },
  })
}

export function useEnvelopeTransactions(envelopeId: string | undefined) {
  return useQuery({
    queryKey: ['transactions', 'envelope', envelopeId],
    enabled: !!envelopeId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('transactions')
        .select('*, categories(name, color)')
        .eq('envelope_id', envelopeId!)
        .order('date', { ascending: false })
        .order('created_at', { ascending: false })
      if (error) throw error
      return data as Transaction[]
    },
  })
}

export interface EnvelopeInput {
  name: string
  kind: EnvelopeKind
  limit_amount: number
  start_date: string
  end_date: string
  color: string
}

/** Saldo contínuo até o fim do mês atual, o mesmo exibido na tela inicial. */
export function useCurrentBalance() {
  const { data: totals } = useMonthlyTotals()
  return totals ? cumulativeUntil(totals, currentMonthKey()) : undefined
}

export function useSaveEnvelope() {
  const { data: member } = useMember()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, input }: { id?: string; input: EnvelopeInput }) => {
      if (id) {
        const { error } = await supabase.from('envelopes').update(input).eq('id', id)
        if (error) throw error
      } else {
        const { error } = await supabase.from('envelopes').insert({ ...input, household_id: member!.household_id })
        if (error) throw error
      }
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['envelopes'] }),
  })
}

export function useArchiveEnvelope() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, archived }: { id: string; archived: boolean }) => {
      const { error } = await supabase.from('envelopes').update({ archived }).eq('id', id)
      if (error) throw error
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['envelopes'] }),
  })
}

export function useDeleteEnvelope() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('envelopes').delete().eq('id', id)
      if (error) throw error
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['envelopes'] })
      queryClient.invalidateQueries({ queryKey: ['transactions'] })
      queryClient.invalidateQueries({ queryKey: ['transaction'] })
    },
  })
}

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '../lib/supabase'
import type { Kind, RecurringRule } from '../lib/types'
import { useAuth } from './useAuth'
import { useMember } from './useHousehold'

export function useRecurringRules() {
  const { data: member } = useMember()
  return useQuery({
    queryKey: ['recurring_rules', member?.household_id],
    enabled: !!member,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('recurring_rules')
        .select('*, categories(name, color)')
        .order('day_of_month')
      if (error) throw error
      return data as RecurringRule[]
    },
  })
}

export interface RuleInput {
  description: string
  amount: number
  kind: Kind
  day_of_month: number
  category_id: string | null
  start_date: string
  end_date: string | null
  is_business: boolean
}

export function useSaveRule() {
  const { session } = useAuth()
  const { data: member } = useMember()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, input }: { id?: string; input: RuleInput }) => {
      if (id) {
        const { error } = await supabase.from('recurring_rules').update(input).eq('id', id)
        if (error) throw error
      } else {
        const { error } = await supabase.from('recurring_rules').insert({
          ...input,
          household_id: member!.household_id,
          created_by: session!.user.id,
        })
        if (error) throw error
      }
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['recurring_rules'] }),
  })
}

export function useToggleRule() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, active }: { id: string; active: boolean }) => {
      const { error } = await supabase.from('recurring_rules').update({ active }).eq('id', id)
      if (error) throw error
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['recurring_rules'] }),
  })
}

export function useDeleteRule() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('recurring_rules').delete().eq('id', id)
      if (error) throw error
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['recurring_rules'] })
      queryClient.invalidateQueries({ queryKey: ['transactions'] })
    },
  })
}

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '../lib/supabase'
import { DEFAULT_CATEGORIES } from '../lib/defaults'
import type { Household, Member } from '../lib/types'
import { useAuth } from './useAuth'

export function useMember() {
  const { session } = useAuth()
  const userId = session?.user.id
  return useQuery({
    queryKey: ['member', userId],
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('members')
        .select('*')
        .eq('user_id', userId!)
        .maybeSingle()
      if (error) throw error
      return data as Member | null
    },
  })
}

export function useHousehold(householdId: string | undefined) {
  return useQuery({
    queryKey: ['household', householdId],
    enabled: !!householdId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('households')
        .select('*')
        .eq('id', householdId!)
        .single()
      if (error) throw error
      return data as Household
    },
  })
}

export function useMembers() {
  const { data: member } = useMember()
  return useQuery({
    queryKey: ['members', member?.household_id],
    enabled: !!member,
    queryFn: async () => {
      const { data, error } = await supabase.from('members').select('*')
      if (error) throw error
      return data as Member[]
    },
  })
}

export function useCreateHousehold() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ name, displayName }: { name: string; displayName: string }) => {
      const { data, error } = await supabase.rpc('create_household', {
        p_name: name,
        p_display_name: displayName,
      })
      if (error) throw error
      const householdId = data as string
      const { error: seedError } = await supabase.from('categories').insert(
        DEFAULT_CATEGORIES.map((c) => ({ ...c, household_id: householdId })),
      )
      if (seedError) throw seedError
      return householdId
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['member'] }),
  })
}

export function useJoinHousehold() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ code, displayName }: { code: string; displayName: string }) => {
      const { error } = await supabase.rpc('join_household', {
        p_code: code,
        p_display_name: displayName,
      })
      if (error) throw error
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['member'] }),
  })
}

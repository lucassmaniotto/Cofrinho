import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '../lib/supabase'
import type { Category, Kind } from '../lib/types'
import { useMember } from './useHousehold'

export function useCategories() {
  const { data: member } = useMember()
  return useQuery({
    queryKey: ['categories', member?.household_id],
    enabled: !!member,
    queryFn: async () => {
      const { data, error } = await supabase.from('categories').select('*').order('name')
      if (error) throw error
      return data as Category[]
    },
  })
}

export function useSaveCategory() {
  const { data: member } = useMember()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (c: { id?: string; name: string; kind: Kind; color: string }) => {
      if (c.id) {
        const { error } = await supabase
          .from('categories')
          .update({ name: c.name, color: c.color })
          .eq('id', c.id)
        if (error) throw error
      } else {
        const { error } = await supabase.from('categories').insert({
          name: c.name,
          kind: c.kind,
          color: c.color,
          household_id: member!.household_id,
        })
        if (error) throw error
      }
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['categories'] }),
  })
}

export function useDeleteCategory() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('categories').delete().eq('id', id)
      if (error) throw error
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['categories'] })
      queryClient.invalidateQueries({ queryKey: ['transactions'] })
    },
  })
}

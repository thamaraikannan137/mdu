import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  createMoney,
  deleteMoney,
  fetchMoney,
  moneyKeys,
  updateMoney,
  type MoneyEntryInput,
} from '@/features/money/moneyApi'

export function useMoney(month: string, customerId = '') {
  return useQuery({
    queryKey: moneyKeys.report(month, customerId),
    queryFn: () => fetchMoney(month, customerId),
    enabled: month !== '',
  })
}

export function useCreateMoney() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: MoneyEntryInput) => createMoney(input),
    onSuccess() {
      void queryClient.invalidateQueries({ queryKey: moneyKeys.all })
    },
  })
}

export function useUpdateMoney() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ entryId, input }: { entryId: string; input: MoneyEntryInput }) => updateMoney(entryId, input),
    onSuccess() {
      void queryClient.invalidateQueries({ queryKey: moneyKeys.all })
    },
  })
}

export function useDeleteMoney() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (entryId: string) => deleteMoney(entryId),
    onSuccess() {
      void queryClient.invalidateQueries({ queryKey: moneyKeys.all })
    },
  })
}

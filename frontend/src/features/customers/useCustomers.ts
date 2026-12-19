import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  createCustomer,
  deleteCustomer,
  fetchCustomer,
  fetchCustomerCredentials,
  fetchCustomers,
  saveCustomerCredentials,
  updateCustomer,
  type CustomerCredential,
  type CustomerInput,
} from '@/features/customers/customerApi'
import { customerKeys } from '@/features/customers/customerKeys'
import type { ListParams } from '@/utils/listQuery'

export function useCustomers(params: ListParams) {
  return useQuery({
    queryKey: customerKeys.list(params),
    queryFn: () => fetchCustomers(params),
  })
}

export function useCustomer(customerId: string) {
  return useQuery({
    queryKey: customerKeys.detail(customerId),
    queryFn: () => fetchCustomer(customerId),
    enabled: customerId !== '',
  })
}

export function useCreateCustomer() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: CustomerInput) => createCustomer(input),
    onSuccess() {
      void queryClient.invalidateQueries({ queryKey: customerKeys.all })
    },
  })
}

export function useUpdateCustomer(customerId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: CustomerInput) => updateCustomer(customerId, input),
    onSuccess(customer) {
      queryClient.setQueryData(customerKeys.detail(customer.id), customer)
      void queryClient.invalidateQueries({ queryKey: customerKeys.all })
    },
  })
}

export function useCustomerCredentials(customerId: string) {
  return useQuery({
    queryKey: customerKeys.credentials(customerId),
    queryFn: () => fetchCustomerCredentials(customerId),
    enabled: customerId !== '',
  })
}

export function useSaveCustomerCredentials(customerId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (items: CustomerCredential[]) => saveCustomerCredentials(customerId, items),
    onSuccess(credentials) {
      queryClient.setQueryData(customerKeys.credentials(customerId), credentials)
    },
  })
}

export function useDeleteCustomer() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (customerId: string) => deleteCustomer(customerId),
    onSuccess() {
      void queryClient.invalidateQueries({ queryKey: customerKeys.all })
    },
  })
}

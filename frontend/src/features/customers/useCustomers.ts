import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  createCustomer,
  createCustomerPaymentRequest,
  deleteCustomer,
  deleteCustomerPaymentRequest,
  fetchCustomer,
  fetchCustomerCredentials,
  fetchCustomerNotes,
  fetchCustomerPaymentRequests,
  fetchCustomers,
  saveCustomerCredentials,
  saveCustomerNotes,
  sendCustomerPaymentReminder,
  updateCustomer,
  updateCustomerPaymentRequest,
  type CustomerCredential,
  type CustomerInput,
  type PaymentRequestInput,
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

export function useCustomerNotes(customerId: string, month: string) {
  return useQuery({
    queryKey: customerKeys.notes(customerId, month),
    queryFn: () => fetchCustomerNotes(customerId, month),
    enabled: customerId !== '' && month !== '',
  })
}

export function useSaveCustomerNotes(customerId: string, month: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (body: string) => saveCustomerNotes(customerId, month, body),
    onSuccess(note) {
      queryClient.setQueryData(customerKeys.notes(customerId, month), note)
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

export function useCustomerPaymentRequests(customerId: string) {
  return useQuery({
    queryKey: customerKeys.paymentRequests(customerId),
    queryFn: () => fetchCustomerPaymentRequests(customerId),
    enabled: customerId !== '',
  })
}

export function useCreateCustomerPaymentRequest(customerId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: PaymentRequestInput) => createCustomerPaymentRequest(customerId, input),
    onSuccess() {
      void queryClient.invalidateQueries({ queryKey: customerKeys.paymentRequests(customerId) })
    },
  })
}

export function useUpdateCustomerPaymentRequest(customerId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ requestId, status }: { requestId: string; status: 'pending' | 'paid' }) =>
      updateCustomerPaymentRequest(customerId, requestId, { status }),
    onSuccess() {
      void queryClient.invalidateQueries({ queryKey: customerKeys.paymentRequests(customerId) })
    },
  })
}

export function useSendCustomerPaymentReminder(customerId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (requestId: string) => sendCustomerPaymentReminder(customerId, requestId),
    onSuccess() {
      void queryClient.invalidateQueries({ queryKey: customerKeys.paymentRequests(customerId) })
    },
  })
}

export function useDeleteCustomerPaymentRequest(customerId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (requestId: string) => deleteCustomerPaymentRequest(customerId, requestId),
    onSuccess() {
      void queryClient.invalidateQueries({ queryKey: customerKeys.paymentRequests(customerId) })
    },
  })
}

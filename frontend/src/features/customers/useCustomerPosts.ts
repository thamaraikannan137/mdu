import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { customerKeys } from '@/features/customers/customerKeys'
import {
  createCustomerPost,
  deleteCustomerPost,
  fetchCustomerPosts,
  type CustomerPostInput,
} from '@/features/customers/videoApi'

export function useCustomerPosts(customerId: string, month: string) {
  return useQuery({
    queryKey: customerKeys.posts(customerId, month),
    queryFn: () => fetchCustomerPosts(customerId, month),
    enabled: customerId !== '' && month !== '',
  })
}

export function useCreateCustomerPost(customerId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: CustomerPostInput) => createCustomerPost(customerId, input),
    onSuccess() {
      void queryClient.invalidateQueries({ queryKey: [...customerKeys.all, 'posts', customerId] })
    },
  })
}

export function useDeleteCustomerPost(customerId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (postId: string) => deleteCustomerPost(customerId, postId),
    onSuccess() {
      void queryClient.invalidateQueries({ queryKey: [...customerKeys.all, 'posts', customerId] })
    },
  })
}

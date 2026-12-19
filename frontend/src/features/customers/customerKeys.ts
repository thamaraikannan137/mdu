import type { ListParams } from '@/utils/listQuery'

export const customerKeys = {
  all: ['customers'] as const,
  list: (params: ListParams) => [...customerKeys.all, 'list', params] as const,
  detail: (customerId: string) => [...customerKeys.all, 'detail', customerId] as const,
  posts: (customerId: string, month: string) => [...customerKeys.all, 'posts', customerId, month] as const,
  credentials: (customerId: string) => [...customerKeys.all, 'credentials', customerId] as const,
}

import type { ListParams } from '@/utils/listQuery'

export const leadKeys = {
  all: ['leads'] as const,
  list: (params: ListParams) => [...leadKeys.all, 'list', params] as const,
  detail: (leadId: string) => [...leadKeys.all, 'detail', leadId] as const,
}

import type { ListParams } from '@/utils/listQuery'

export const employeeKeys = {
  all: ['employees'] as const,
  list: (params: ListParams) => [...employeeKeys.all, 'list', params] as const,
  detail: (employeeId: string) => [...employeeKeys.all, 'detail', employeeId] as const,
}

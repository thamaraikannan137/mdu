import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  createEmployee,
  fetchEmployee,
  fetchEmployees,
  fetchRoles,
  updateEmployee,
  type EmployeeInput,
} from '@/features/employees/employeeApi'
import { employeeKeys } from '@/features/employees/employeeKeys'
import type { ListParams } from '@/utils/listQuery'

export function useEmployees(params: ListParams) {
  return useQuery({
    queryKey: employeeKeys.list(params),
    queryFn: () => fetchEmployees(params),
  })
}

export function useRoles() {
  return useQuery({
    queryKey: [...employeeKeys.all, 'roles'] as const,
    queryFn: fetchRoles,
  })
}

export function useEmployee(employeeId: string) {
  return useQuery({
    queryKey: employeeKeys.detail(employeeId),
    queryFn: () => fetchEmployee(employeeId),
    enabled: employeeId !== '',
  })
}

export function useCreateEmployee() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: EmployeeInput) => createEmployee(input),
    onSuccess() {
      void queryClient.invalidateQueries({ queryKey: employeeKeys.all })
    },
  })
}

export function useUpdateEmployee(employeeId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: EmployeeInput) => updateEmployee(employeeId, input),
    onSuccess(employee) {
      queryClient.setQueryData(employeeKeys.detail(employee.id), employee)
      void queryClient.invalidateQueries({ queryKey: employeeKeys.all })
    },
  })
}

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { companyKeys, fetchCompany, saveCompany, type CompanyInput } from '@/features/company/companyApi'

export function useCompany() {
  return useQuery({
    queryKey: companyKeys.all,
    queryFn: fetchCompany,
  })
}

export function useSaveCompany() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: CompanyInput) => saveCompany(input),
    onSuccess() {
      void queryClient.invalidateQueries({ queryKey: companyKeys.all })
    },
  })
}

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { customerKeys } from '@/features/customers/customerKeys'
import {
  convertLead,
  createLead,
  deleteLead,
  fetchLead,
  fetchLeads,
  updateLead,
  type LeadConvertInput,
  type LeadInput,
} from '@/features/leads/leadApi'
import { leadKeys } from '@/features/leads/leadKeys'
import type { ListParams } from '@/utils/listQuery'

export function useLeads(params: ListParams) {
  return useQuery({
    queryKey: leadKeys.list(params),
    queryFn: () => fetchLeads(params),
  })
}

export function useLead(leadId: string) {
  return useQuery({
    queryKey: leadKeys.detail(leadId),
    queryFn: () => fetchLead(leadId),
    enabled: leadId !== '',
  })
}

export function useCreateLead() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: LeadInput) => createLead(input),
    onSuccess() {
      void queryClient.invalidateQueries({ queryKey: leadKeys.all })
    },
  })
}

export function useUpdateLead(leadId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: LeadInput) => updateLead(leadId, input),
    onSuccess(lead) {
      queryClient.setQueryData(leadKeys.detail(lead.id), lead)
      void queryClient.invalidateQueries({ queryKey: leadKeys.all })
    },
  })
}

export function useConvertLead(leadId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: LeadConvertInput) => convertLead(leadId, input),
    onSuccess(lead) {
      queryClient.setQueryData(leadKeys.detail(lead.id), lead)
      void queryClient.invalidateQueries({ queryKey: leadKeys.all })
      void queryClient.invalidateQueries({ queryKey: customerKeys.all })
    },
  })
}

export function useDeleteLead() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (leadId: string) => deleteLead(leadId),
    onSuccess() {
      void queryClient.invalidateQueries({ queryKey: leadKeys.all })
    },
  })
}

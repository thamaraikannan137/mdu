import { api } from '@/services/api'
import { toQueryString, type ListParams } from '@/utils/listQuery'

export type Lead = {
  id: string
  company_name: string
  first_name: string | null
  last_name: string | null
  email: string | null
  phone: string | null
  address: string | null
  city: string | null
  state: string | null
  country: string | null
  pincode: string | null
  enquiry: string
  status: 'enquiry' | 'converted'
  customer_id: string | null
  created_at: string
  updated_at: string
  created_by: string | null
  updated_by: string | null
}

export type LeadInput = {
  company_name: string
  first_name: string
  last_name: string
  email: string
  phone: string
  address: string
  city: string
  state: string
  country: string
  pincode: string
  enquiry: string
}

export type LeadPage = {
  items: Lead[]
  total: number
  limit: number
  offset: number
}

export type LeadConvertInput = {
  video_limit: number
  poster_limit: number
  spend_limit: number
}

export function emptyLeadInput(): LeadInput {
  return {
    company_name: '',
    first_name: '',
    last_name: '',
    email: '',
    phone: '',
    address: '',
    city: '',
    state: '',
    country: '',
    pincode: '',
    enquiry: '',
  }
}

export function toLeadInput(lead: Lead): LeadInput {
  return {
    company_name: lead.company_name,
    first_name: lead.first_name ?? '',
    last_name: lead.last_name ?? '',
    email: lead.email ?? '',
    phone: lead.phone ?? '',
    address: lead.address ?? '',
    city: lead.city ?? '',
    state: lead.state ?? '',
    country: lead.country ?? '',
    pincode: lead.pincode ?? '',
    enquiry: lead.enquiry,
  }
}

export function fetchLeads(params: ListParams): Promise<LeadPage> {
  return api.get<LeadPage>(`/leads?${toQueryString(params)}&status=enquiry`)
}

export function fetchLead(leadId: string): Promise<Lead> {
  return api.get<Lead>(`/leads/${leadId}`)
}

export function createLead(input: LeadInput): Promise<Lead> {
  return api.post<Lead>('/leads', input)
}

export function updateLead(leadId: string, input: LeadInput): Promise<Lead> {
  return api.patch<Lead>(`/leads/${leadId}`, input)
}

export function convertLead(leadId: string, input: LeadConvertInput): Promise<Lead> {
  return api.post<Lead>(`/leads/${leadId}/convert`, input)
}

export function deleteLead(leadId: string): Promise<void> {
  return api.delete(`/leads/${leadId}`)
}

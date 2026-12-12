import { api } from '@/services/api'

export type Company = {
  id: string
  company_name: string
  gstin: string | null
  email: string | null
  phone: string | null
  address: string | null
  city: string | null
  state: string | null
  country: string | null
  pincode: string | null
}

export type CompanyInput = {
  company_name: string
  gstin: string
  email: string
  phone: string
  address: string
  city: string
  state: string
  country: string
  pincode: string
}

export const companyKeys = {
  all: ['company'] as const,
}

export function fetchCompany(): Promise<Company> {
  return api.get<Company>('/company')
}

export function saveCompany(input: CompanyInput): Promise<Company> {
  return api.put<Company>('/company', {
    company_name: input.company_name.trim(),
    gstin: input.gstin.trim().toUpperCase(),
    email: input.email.trim() || null,
    phone: input.phone.trim() || null,
    address: input.address.trim() || null,
    city: input.city.trim() || null,
    state: input.state.trim() || null,
    country: input.country.trim() || null,
    pincode: input.pincode.trim() || null,
  })
}

export function toCompanyInput(company: Company): CompanyInput {
  return {
    company_name: company.company_name,
    gstin: company.gstin ?? '',
    email: company.email ?? '',
    phone: company.phone ?? '',
    address: company.address ?? '',
    city: company.city ?? '',
    state: company.state ?? '',
    country: company.country ?? '',
    pincode: company.pincode ?? '',
  }
}

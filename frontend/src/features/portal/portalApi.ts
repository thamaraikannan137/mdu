import { api } from '@/services/api'
import type { CustomerMonthlyNote } from '@/features/customers/customerApi'
import type { CustomerPost } from '@/features/customers/videoApi'

export type PortalCustomer = {
  id: string
  company_name: string
  first_name: string | null
  last_name: string | null
  email: string | null
  phone: string | null
  video_limit: number
  poster_limit: number
}

export type PortalPaymentStatus = 'pending' | 'paid'

export type PortalPayment = {
  id: string
  month: string
  amount_paise: number
  due_on: string | null
  note: string | null
  status: PortalPaymentStatus
  last_reminded_at: string | null
  reminder_count: number
}

export type PortalPaymentList = {
  items: PortalPayment[]
}

export type PortalDashboard = {
  customer: PortalCustomer
  month: string
  videos: number
  posters: number
  instagram: number
  facebook: number
  youtube: number
  note: CustomerMonthlyNote
  recent_posts: CustomerPost[]
  pending_payments: PortalPayment[]
}

export type PortalProgress = {
  month: string
  videos: number
  posters: number
  instagram: number
  facebook: number
  youtube: number
  video_limit: number
  poster_limit: number
  items: CustomerPost[]
}

export function fetchPortalDashboard(month: string): Promise<PortalDashboard> {
  return api.get<PortalDashboard>(`/portal?month=${month}`)
}

export function fetchPortalProgress(month: string): Promise<PortalProgress> {
  return api.get<PortalProgress>(`/portal/progress?month=${month}`)
}

export function fetchPortalNotes(month: string): Promise<CustomerMonthlyNote> {
  return api.get<CustomerMonthlyNote>(`/portal/notes?month=${month}`)
}

export function fetchPortalPayments(): Promise<PortalPaymentList> {
  return api.get<PortalPaymentList>('/portal/payments')
}

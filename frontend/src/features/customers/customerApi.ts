import { api } from '@/services/api'
import { toQueryString, type ListParams } from '@/utils/listQuery'

export type Customer = {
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
  video_limit: number
  poster_limit: number
  spend_limit: number
  login_enabled: boolean
  created_at: string
  updated_at: string
  created_by: string | null
  updated_by: string | null
}

export type CustomerInput = {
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
  video_limit: string
  poster_limit: string
  spend_limit: string
  password: string
}

export type CustomerPage = {
  items: Customer[]
  total: number
  limit: number
  offset: number
}

export function emptyCustomerInput(): CustomerInput {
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
    video_limit: '',
    poster_limit: '',
    spend_limit: '',
    password: '',
  }
}

export function toCustomerInput(customer: Customer): CustomerInput {
  return {
    company_name: customer.company_name,
    first_name: customer.first_name ?? '',
    last_name: customer.last_name ?? '',
    email: customer.email ?? '',
    phone: customer.phone ?? '',
    address: customer.address ?? '',
    city: customer.city ?? '',
    state: customer.state ?? '',
    country: customer.country ?? '',
    pincode: customer.pincode ?? '',
    video_limit: String(customer.video_limit),
    poster_limit: String(customer.poster_limit),
    spend_limit: String(customer.spend_limit),
    password: '',
  }
}

function customerPayload(input: CustomerInput) {
  const { password, ...details } = input
  return {
    ...details,
    video_limit: Number(input.video_limit),
    poster_limit: Number(input.poster_limit),
    spend_limit: Number(input.spend_limit),
    ...(password.trim() ? { password: password.trim() } : {}),
  }
}

export function fetchCustomers(params: ListParams): Promise<CustomerPage> {
  return api.get<CustomerPage>(`/customers?${toQueryString(params)}`)
}

export function fetchCustomer(customerId: string): Promise<Customer> {
  return api.get<Customer>(`/customers/${customerId}`)
}

export function createCustomer(input: CustomerInput): Promise<Customer> {
  return api.post<Customer>('/customers', customerPayload(input))
}

export function updateCustomer(customerId: string, input: CustomerInput): Promise<Customer> {
  return api.patch<Customer>(`/customers/${customerId}`, customerPayload(input))
}

export function deleteCustomer(customerId: string): Promise<void> {
  return api.delete(`/customers/${customerId}`)
}

export type CredentialPlatform = 'instagram' | 'facebook' | 'email' | 'youtube'

export type CustomerCredential = {
  platform: CredentialPlatform
  username: string
  password: string
  page_url: string
}

export type CustomerCredentials = {
  customer_id: string
  items: CustomerCredential[]
}

export function fetchCustomerCredentials(customerId: string): Promise<CustomerCredentials> {
  return api.get<CustomerCredentials>(`/customers/${customerId}/credentials`)
}

export function saveCustomerCredentials(customerId: string, items: CustomerCredential[]): Promise<CustomerCredentials> {
  return api.put<CustomerCredentials>(`/customers/${customerId}/credentials`, { items })
}

export type CustomerMonthlyNote = {
  customer_id: string
  month: string
  body: string | null
  updated_at: string | null
}

export function fetchCustomerNotes(customerId: string, month: string): Promise<CustomerMonthlyNote> {
  return api.get<CustomerMonthlyNote>(`/customers/${customerId}/notes?month=${month}`)
}

export function saveCustomerNotes(customerId: string, month: string, body: string): Promise<CustomerMonthlyNote> {
  return api.put<CustomerMonthlyNote>(`/customers/${customerId}/notes?month=${month}`, { body })
}

export type PaymentRequestStatus = 'pending' | 'paid'

export type PaymentRequest = {
  id: string
  customer_id: string
  month: string
  amount_paise: number
  due_on: string | null
  note: string | null
  status: PaymentRequestStatus
  last_reminded_at: string | null
  reminder_count: number
  created_at: string
  updated_at: string
  created_by: string | null
  updated_by: string | null
}

export type PaymentRequestList = {
  items: PaymentRequest[]
}

export type PaymentRequestInput = {
  month: string
  amount_paise: number
  due_on: string | null
  note: string | null
}

export type PaymentReminder = PaymentRequest & {
  company_name: string
  email: string | null
  phone: string | null
  message: string
}

export function fetchCustomerPaymentRequests(customerId: string): Promise<PaymentRequestList> {
  return api.get<PaymentRequestList>(`/customers/${customerId}/payment-requests`)
}

export function createCustomerPaymentRequest(
  customerId: string,
  input: PaymentRequestInput,
): Promise<PaymentRequest> {
  return api.post<PaymentRequest>(`/customers/${customerId}/payment-requests`, input)
}

export function updateCustomerPaymentRequest(
  customerId: string,
  requestId: string,
  input: { status?: PaymentRequestStatus },
): Promise<PaymentRequest> {
  return api.patch<PaymentRequest>(`/customers/${customerId}/payment-requests/${requestId}`, input)
}

export function sendCustomerPaymentReminder(customerId: string, requestId: string): Promise<PaymentReminder> {
  return api.post<PaymentReminder>(`/customers/${customerId}/payment-requests/${requestId}/remind`, {})
}

export function deleteCustomerPaymentRequest(customerId: string, requestId: string): Promise<void> {
  return api.delete(`/customers/${customerId}/payment-requests/${requestId}`)
}

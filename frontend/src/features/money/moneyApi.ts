import { api } from '@/services/api'

export type MoneyKind = 'purchase' | 'client' | 'income'
export type PaymentMode = 'cash' | 'upi' | 'bank' | 'card' | 'cheque'

export type MoneyEntry = {
  id: string
  kind: MoneyKind
  spent_on: string
  amount_paise: number
  customer_id: string | null
  customer_name: string | null
  category: string
  payment_mode: PaymentMode
  description: string
  party: string | null
  created_at: string
  updated_at: string
  created_by: string | null
  updated_by: string | null
}

export type MoneyEntryInput = {
  kind: MoneyKind
  spent_on: string
  amount_paise: number
  customer_id: string | null
  category: string
  payment_mode: PaymentMode
  description: string
  party: string | null
}

export type MoneyTotals = {
  income: number
  expense: number
  balance: number
}

export type MoneyCustomerTotal = {
  customer_id: string
  company_name: string
  income: number
  expense: number
}

export type MoneyReport = {
  month: string
  overall: MoneyTotals
  month_totals: MoneyTotals
  purchases: number
  client_expenses: number
  income: number
  spend_limit: number | null
  by_customer: MoneyCustomerTotal[]
  items: MoneyEntry[]
}

export const moneyKeys = {
  all: ['money'] as const,
  report: (month: string, customerId: string) => [...moneyKeys.all, month, customerId] as const,
}

export function fetchMoney(month: string, customerId = ''): Promise<MoneyReport> {
  const customer = customerId === '' ? '' : `&customer_id=${customerId}`
  return api.get<MoneyReport>(`/money?month=${month}${customer}`)
}

export function createMoney(input: MoneyEntryInput): Promise<MoneyEntry> {
  return api.post<MoneyEntry>('/money', input)
}

export function updateMoney(entryId: string, input: MoneyEntryInput): Promise<MoneyEntry> {
  return api.patch<MoneyEntry>(`/money/${entryId}`, input)
}

export function deleteMoney(entryId: string): Promise<void> {
  return api.delete(`/money/${entryId}`)
}

export function formatRupees(paise: number): string {
  const sign = paise < 0 ? '-' : ''
  const abs = Math.abs(paise)
  const rupees = Math.floor(abs / 100)
  const rest = String(abs % 100).padStart(2, '0')
  return `${sign}₹${rupees.toLocaleString('en-IN')}.${rest}`
}

export function rupeesToPaise(value: string): number | null {
  const trimmed = value.trim()
  if (!/^\d+(\.\d{1,2})?$/.test(trimmed)) return null
  const [whole, fraction = ''] = trimmed.split('.')
  const paise = Number(whole) * 100 + Number(fraction.padEnd(2, '0'))
  if (!Number.isSafeInteger(paise) || paise < 1) return null
  return paise
}

export function paiseToInput(paise: number): string {
  const rupees = Math.floor(paise / 100)
  const rest = paise % 100
  if (rest === 0) return String(rupees)
  return `${rupees}.${String(rest).padStart(2, '0')}`
}

export const categoryOptions: Record<MoneyKind, { value: string; label: string }[]> = {
  purchase: [
    { value: 'software', label: 'Software' },
    { value: 'equipment', label: 'Equipment' },
    { value: 'office', label: 'Office' },
    { value: 'salary', label: 'Salary' },
    { value: 'travel', label: 'Travel' },
    { value: 'other', label: 'Other' },
  ],
  client: [
    { value: 'ads', label: 'Ads' },
    { value: 'production', label: 'Production' },
    { value: 'travel', label: 'Travel' },
    { value: 'other', label: 'Other' },
  ],
  income: [
    { value: 'payment', label: 'Payment' },
    { value: 'other', label: 'Other' },
  ],
}

export const paymentModes: { value: PaymentMode; label: string }[] = [
  { value: 'cash', label: 'Cash' },
  { value: 'upi', label: 'UPI' },
  { value: 'bank', label: 'Bank transfer' },
  { value: 'card', label: 'Card' },
  { value: 'cheque', label: 'Cheque' },
]

export function kindLabel(kind: MoneyKind): string {
  if (kind === 'purchase') return 'Purchase'
  if (kind === 'client') return 'Client expense'
  return 'Income'
}

export function paymentModeLabel(mode: PaymentMode): string {
  return paymentModes.find((item) => item.value === mode)?.label ?? mode
}

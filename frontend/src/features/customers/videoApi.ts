import { api } from '@/services/api'

export type PostKind = 'video' | 'poster'
export type Platform = 'instagram' | 'facebook' | 'youtube'

export type CustomerPost = {
  id: string
  customer_id: string
  kind: PostKind
  description: string
  posted_on: string
  instagram: boolean
  facebook: boolean
  youtube: boolean
  duration_seconds: number | null
  created_at: string
  updated_at: string
  created_by: string | null
  updated_by: string | null
}

export type CustomerPostInput = {
  kind: PostKind
  description: string
  posted_on: string
  instagram: boolean
  facebook: boolean
  youtube: boolean
  duration_seconds: number | null
}

export type CustomerPostMonth = {
  month: string
  videos: number
  posters: number
  instagram: number
  facebook: number
  youtube: number
  items: CustomerPost[]
}

export function fetchCustomerPosts(customerId: string, month: string): Promise<CustomerPostMonth> {
  return api.get<CustomerPostMonth>(`/customers/${customerId}/posts?month=${month}`)
}

export function createCustomerPost(customerId: string, input: CustomerPostInput): Promise<CustomerPost> {
  return api.post<CustomerPost>(`/customers/${customerId}/posts`, input)
}

export function deleteCustomerPost(customerId: string, postId: string): Promise<void> {
  return api.delete(`/customers/${customerId}/posts/${postId}`)
}

export function formatDuration(seconds: number | null): string {
  if (seconds === null) return '—'
  const minutes = Math.floor(seconds / 60)
  const rest = seconds % 60
  if (minutes === 0) return `${rest}s`
  return `${minutes}:${String(rest).padStart(2, '0')}`
}

export function platformLabels(post: Pick<CustomerPost, Platform>): string {
  const labels = [
    post.instagram ? 'Instagram' : '',
    post.facebook ? 'Facebook' : '',
    post.youtube ? 'YouTube' : '',
  ].filter(Boolean)
  return labels.join(', ')
}

import { api } from '@/services/api'

export type User = {
  id: string
  email: string
  created_at: string
  updated_at: string
  created_by: string | null
  updated_by: string | null
}

export type Credentials = {
  email: string
  password: string
}

export type Session = {
  user: User
  employee_id: string | null
  employee_name: string | null
  customer_id: string | null
  customer_name: string | null
  role: string | null
  permissions: string[]
}

export type LoginResult = Session & {
  access_token: string
  token_type: 'bearer'
}

export function login(credentials: Credentials): Promise<LoginResult> {
  return api.post<LoginResult>('/auth/login', credentials)
}

export function fetchSession(): Promise<Session> {
  return api.get<Session>('/auth/me')
}

import { api } from '@/services/api'
import { toQueryString, type ListParams } from '@/utils/listQuery'

export type Role = {
  id: string
  name: string
  description: string
  permissions: string[]
}

export type Employee = {
  id: string
  first_name: string
  last_name: string
  email: string
  job_title: string
  joined_on: string | null
  date_of_birth: string | null
  role: { id: string; name: string }
  can_sign_in: boolean
  phone: string
  address: string
  city: string
  state: string
  country: string
  pincode: string
  created_at: string
  updated_at: string
  created_by: string | null
  updated_by: string | null
}

export type EmployeeInput = {
  first_name: string
  last_name: string
  email: string
  password: string
  role_id: string
  job_title: string
  joined_on: string
  date_of_birth: string
  phone: string
  address: string
  city: string
  state: string
  country: string
  pincode: string
}

export type EmployeePage = {
  items: Employee[]
  total: number
  limit: number
  offset: number
}

export function emptyEmployeeInput(): EmployeeInput {
  return {
    first_name: '',
    last_name: '',
    email: '',
    password: '',
    role_id: '',
    job_title: '',
    joined_on: '',
    date_of_birth: '',
    phone: '',
    address: '',
    city: '',
    state: '',
    country: '',
    pincode: '',
  }
}

export function toEmployeeInput(employee: Employee): EmployeeInput {
  return {
    first_name: employee.first_name,
    last_name: employee.last_name,
    email: employee.email,
    password: '',
    role_id: employee.role.id,
    job_title: employee.job_title,
    joined_on: employee.joined_on ?? '',
    date_of_birth: employee.date_of_birth ?? '',
    phone: employee.phone,
    address: employee.address,
    city: employee.city,
    state: employee.state,
    country: employee.country,
    pincode: employee.pincode,
  }
}

export function fetchEmployees(params: ListParams): Promise<EmployeePage> {
  return api.get<EmployeePage>(`/employees?${toQueryString(params)}`)
}

export function fetchEmployee(employeeId: string): Promise<Employee> {
  return api.get<Employee>(`/employees/${employeeId}`)
}

export function createEmployee(input: EmployeeInput): Promise<Employee> {
  return api.post<Employee>('/employees', input)
}

export function updateEmployee(employeeId: string, input: EmployeeInput): Promise<Employee> {
  const { password, ...details } = input
  return api.patch<Employee>(`/employees/${employeeId}`, password ? input : details)
}

export function deleteEmployee(employeeId: string): Promise<void> {
  return api.delete(`/employees/${employeeId}`)
}

export function fetchRoles(): Promise<Role[]> {
  return api.get<Role[]>('/roles')
}

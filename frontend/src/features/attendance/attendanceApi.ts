import { api } from '@/services/api'

export type AttendanceStatus = 'present' | 'half_day' | 'absent' | 'leave'

export type AttendanceSpan = {
  in_time: string
  out_time: string | null
}

export type AttendanceRosterItem = {
  employee_id: string
  employee_name: string
  status: AttendanceStatus | null
  spans: AttendanceSpan[]
}

export type AttendanceRoster = {
  work_date: string
  items: AttendanceRosterItem[]
}

export type AttendanceMark = {
  employee_id: string
  status: AttendanceStatus
  spans: AttendanceSpan[]
}

export type AttendanceDaySave = {
  work_date: string
  marks: AttendanceMark[]
}

export type AttendanceRangeDay = {
  work_date: string
  status: AttendanceStatus
  spans: AttendanceSpan[]
}

export type AttendanceRangeItem = {
  employee_id: string
  employee_name: string
  days: AttendanceRangeDay[]
}

export type AttendanceRange = {
  start: string
  end: string
  items: AttendanceRangeItem[]
}

export function fetchAttendanceDay(workDate: string): Promise<AttendanceRoster> {
  return api.get<AttendanceRoster>(`/attendance/day?work_date=${workDate}`)
}

export function saveAttendanceDay(body: AttendanceDaySave): Promise<AttendanceRoster> {
  return api.post<AttendanceRoster>('/attendance/day', body)
}

export function fetchAttendanceRange(start: string, end: string): Promise<AttendanceRange> {
  return api.get<AttendanceRange>(`/attendance/range?start=${start}&end=${end}`)
}

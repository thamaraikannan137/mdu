import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  fetchAttendanceDay,
  fetchAttendanceRange,
  saveAttendanceDay,
  type AttendanceDaySave,
} from '@/features/attendance/attendanceApi'
import { attendanceKeys } from '@/features/attendance/attendanceKeys'

export function useAttendanceDay(workDate: string) {
  return useQuery({
    queryKey: attendanceKeys.day(workDate),
    queryFn: () => fetchAttendanceDay(workDate),
  })
}

export function useAttendanceRange(start: string, end: string, enabled: boolean) {
  return useQuery({
    queryKey: attendanceKeys.range(start, end),
    queryFn: () => fetchAttendanceRange(start, end),
    enabled,
    placeholderData: keepPreviousData,
  })
}

export function useSaveAttendanceDay() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (body: AttendanceDaySave) => saveAttendanceDay(body),
    onSuccess(roster) {
      queryClient.setQueryData(attendanceKeys.day(roster.work_date), roster)
      void queryClient.invalidateQueries({ queryKey: attendanceKeys.all })
    },
  })
}

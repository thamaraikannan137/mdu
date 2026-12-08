export const attendanceKeys = {
  all: ['attendance'] as const,
  day: (workDate: string) => [...attendanceKeys.all, 'day', workDate] as const,
  range: (start: string, end: string) => [...attendanceKeys.all, 'range', start, end] as const,
}

import type { AttendanceSpan, AttendanceStatus } from '@/features/attendance/attendanceApi'
import { dayjs } from '@/utils/dayjs'

export function formatClock(value: string): string {
  const parsed = dayjs(value.slice(0, 5), 'HH:mm', true)
  return parsed.isValid() ? parsed.format('hh:mm A') : value.slice(0, 5)
}

export type DraftSpan = {
  in_time: string
  out_time: string
}

export type Draft = {
  status: AttendanceStatus | null
  spans: DraftSpan[]
}

export function formatSpans(spans: AttendanceSpan[]): string {
  if (spans.length === 0) return '—'
  return spans
    .map((span) => {
      const start = formatClock(span.in_time)
      const end = span.out_time ? formatClock(span.out_time) : ''
      return end ? `${start}–${end}` : `${start}–`
    })
    .join(', ')
}

export function validateDraft(draft: Draft): string | null {
  if (draft.status === null || draft.status === 'absent') return null
  const ordered = [...draft.spans].sort((left, right) => left.in_time.localeCompare(right.in_time))
  const seen = new Set<string>()
  let previousEnd: string | null = null
  for (const span of ordered) {
    if (!span.in_time) return 'Enter an in time'
    if (span.out_time && span.out_time <= span.in_time) return 'Out time must be after in time'
    if (seen.has(span.in_time)) return 'Each in time can be used once'
    seen.add(span.in_time)
    if (previousEnd && span.in_time < previousEnd) return 'In and out times overlap'
    previousEnd = span.out_time || span.in_time
  }
  return null
}

export function draftToSpans(spans: DraftSpan[]): AttendanceSpan[] {
  return spans
    .filter((span) => span.in_time)
    .map((span) => ({
      in_time: `${span.in_time}:00`,
      out_time: span.out_time ? `${span.out_time}:00` : null,
    }))
}

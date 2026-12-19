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

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return '?'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
}

function minutesBetween(start: string, end: string): number {
  const from = dayjs(start.slice(0, 5), 'HH:mm', true)
  const to = dayjs(end.slice(0, 5), 'HH:mm', true)
  if (!from.isValid() || !to.isValid()) return 0
  return Math.max(0, to.diff(from, 'minute'))
}

function formatWorkedMinutes(total: number): string {
  const hours = Math.floor(total / 60)
  const minutes = total % 60
  if (hours === 0) return `${minutes}m`
  if (minutes === 0) return `${hours}h`
  return `${hours}h ${minutes}m`
}

export function workedSummary(spans: { in_time: string; out_time: string | null }[]): {
  duration: string | null
  openSince: string | null
} {
  let total = 0
  let openSince: string | null = null
  for (const span of spans) {
    if (span.in_time && span.out_time) total += minutesBetween(span.in_time, span.out_time)
    else if (span.in_time && !span.out_time) openSince = formatClock(span.in_time)
  }
  return {
    duration: total > 0 ? formatWorkedMinutes(total) : null,
    openSince,
  }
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

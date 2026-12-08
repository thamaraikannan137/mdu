import Chip from '@mui/material/Chip'

type AttendanceStatus = 'present' | 'half_day' | 'absent' | 'leave'

const label: Record<AttendanceStatus, string> = {
  present: 'Present',
  half_day: 'Half day',
  absent: 'Absent',
  leave: 'Leave',
}

const color: Record<AttendanceStatus, 'success' | 'warning' | 'error' | 'info'> = {
  present: 'success',
  half_day: 'warning',
  absent: 'error',
  leave: 'info',
}

export function StatusChip({ status }: { status: AttendanceStatus | null }) {
  if (status === null) return <Chip size="small" label="Not marked" />
  return <Chip size="small" color={color[status]} label={label[status]} />
}

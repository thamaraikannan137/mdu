import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import Chip from '@mui/material/Chip'
import CircularProgress from '@mui/material/CircularProgress'
import Typography from '@mui/material/Typography'
import { DataTable, type DataColumn } from '@/components/ui/DataTable/DataTable'
import { StatusChip } from '@/components/ui/StatusChip/StatusChip'
import type { AttendanceRosterItem, AttendanceSpan, AttendanceStatus } from '@/features/attendance/attendanceApi'
import { formatClock, formatSpans } from '@/features/attendance/attendanceFormat'
import { useAttendanceDay } from '@/features/attendance/useAttendance'
import { useCan, useSession } from '@/features/auth/useSession'
import { CustomerDashboardPage } from '@/features/portal/pages/CustomerDashboardPage'
import { useTableQuery } from '@/hooks/useTableQuery'
import { dayjs } from '@/utils/dayjs'

type AttendanceFilter = AttendanceStatus | 'unmarked'

const columns: DataColumn<AttendanceRosterItem>[] = [
  { key: 'employee_name', title: 'Employee', sortable: true, render: (row) => row.employee_name },
  { key: 'status', title: 'Status', sortable: true, render: (row) => <StatusChip status={row.status} /> },
  { key: 'hours', title: 'Hours', sortable: true, render: (row) => hoursLabel(row) },
  {
    key: 'times',
    title: 'Times',
    sortable: true,
    render: (row) =>
      row.spans.length === 0 ? (
        '—'
      ) : (
        <span className="flex flex-col gap-1">
          {row.spans.map((span, index) => (
            <span key={`${span.in_time}-${index}`}>
              {formatClock(span.in_time)}–{span.out_time ? formatClock(span.out_time) : '…'}
            </span>
          ))}
        </span>
      ),
  },
]

function sortValue(item: AttendanceRosterItem, field: string): string {
  if (field === 'status') {
    if (item.status === 'present') return 'Present'
    if (item.status === 'half_day') return 'Half day'
    if (item.status === 'absent') return 'Absent'
    if (item.status === 'leave') return 'Leave'
    return 'Not marked'
  }
  if (field === 'times') return formatSpans(item.spans)
  if (field === 'hours') return String(workedMinutes(item.spans)).padStart(6, '0')
  return item.employee_name
}

function hoursLabel(item: AttendanceRosterItem): string {
  if (item.status === 'absent' || item.spans.length === 0) return '—'
  const minutes = workedMinutes(item.spans)
  if (minutes <= 0) return '—'
  return formatHours(minutes)
}

function minutesBetween(start: string, end: string): number {
  const [startHour, startMinute] = start.split(':').map(Number)
  const [endHour, endMinute] = end.split(':').map(Number)
  return endHour * 60 + endMinute - (startHour * 60 + startMinute)
}

function formatHours(minutes: number): string {
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  if (rest === 0) return `${hours}h`
  return `${hours}h ${rest}m`
}

function workedMinutes(spans: AttendanceSpan[]): number {
  return spans.reduce((total, span) => {
    if (!span.out_time) return total
    return total + minutesBetween(span.in_time, span.out_time)
  }, 0)
}

function TimePairs({ spans }: { spans: AttendanceSpan[] }) {
  if (spans.length === 0) {
    return (
      <Typography color="text.secondary" className="rounded-lg border border-dashed border-slate-300 px-4 py-8 text-center">
        No times recorded yet
      </Typography>
    )
  }

  return (
    <ol className="m-0 flex list-none flex-col gap-3 p-0">
      {spans.map((span, index) => (
        <li key={`${span.in_time}-${index}`} className="rounded-lg border border-slate-200 bg-white p-4">
          <div className="grid grid-cols-[auto_1fr_1fr] items-center gap-4">
            <Typography variant="body2" color="text.secondary" className="w-6 font-semibold">
              {index + 1}
            </Typography>
            <div>
              <Typography variant="body2" color="text.secondary">
                In
              </Typography>
              <Typography variant="h6">{formatClock(span.in_time)}</Typography>
            </div>
            <div>
              <Typography variant="body2" color="text.secondary">
                Out
              </Typography>
              <Typography variant="h6" className={span.out_time ? '' : 'text-amber-700'}>
                {span.out_time ? formatClock(span.out_time) : 'Still in'}
              </Typography>
            </div>
          </div>
        </li>
      ))}
    </ol>
  )
}

function EmployeeDashboard() {
  const navigate = useNavigate()
  const session = useSession()
  const today = dayjs().format('YYYY-MM-DD')
  const rosterQuery = useAttendanceDay(today)
  const mine = rosterQuery.data?.items[0]
  const name = mine?.employee_name ?? session.data?.employee_name ?? 'Today'
  const stillIn = mine?.spans.some((span) => span.out_time === null) ?? false

  const minutes = mine ? workedMinutes(mine.spans) : 0

  return (
    <div className="flex w-full max-w-3xl flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Typography variant="h5">{name}</Typography>
          <Typography color="text.secondary">{dayjs().format('dddd, D MMM YYYY')}</Typography>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Button variant="outlined" className="w-full sm:w-auto" onClick={() => navigate('/profile')}>
            Profile
          </Button>
          <Button variant="outlined" className="w-full sm:w-auto" onClick={() => navigate('/attendance?view=week')}>
            Week
          </Button>
          <Button variant="contained" className="w-full sm:w-auto" onClick={() => navigate(`/attendance?date=${today}`)}>
            Update timesheet
          </Button>
        </div>
      </div>
      {rosterQuery.isPending ? (
        <div className="flex justify-center p-8">
          <CircularProgress />
        </div>
      ) : null}
      {rosterQuery.isError ? <Alert severity="error">{rosterQuery.error.message}</Alert> : null}
      {rosterQuery.isSuccess && !mine ? (
        <Typography color="text.secondary">No attendance record for today</Typography>
      ) : null}
      {mine ? (
        <>
          <div className="grid grid-cols-3 gap-3">
            <Card className="border border-slate-200">
              <div className="flex flex-col gap-2 p-4">
                <Typography variant="body2" color="text.secondary">
                  Status
                </Typography>
                <StatusChip status={mine.status} />
              </div>
            </Card>
            <Card className="border border-slate-200">
              <div className="flex flex-col gap-1 p-4">
                <Typography variant="body2" color="text.secondary">
                  Time pairs
                </Typography>
                <Typography variant="h5">{mine.status === 'absent' ? 0 : mine.spans.length}</Typography>
              </div>
            </Card>
            <Card className="border border-slate-200">
              <div className="flex flex-col gap-1 p-4">
                <Typography variant="body2" color="text.secondary">
                  Hours
                </Typography>
                <Typography variant="h5">{mine.status === 'absent' ? '0h' : formatHours(minutes)}</Typography>
              </div>
            </Card>
          </div>
          {stillIn ? <Alert severity="warning">You are still clocked in</Alert> : null}
          {mine.status === 'absent' ? (
            <Typography color="text.secondary">No in or out times on an absent day</Typography>
          ) : (
            <TimePairs spans={mine.spans} />
          )}
        </>
      ) : null}
    </div>
  )
}

function TeamDashboard() {
  const navigate = useNavigate()
  const canMark = useCan('attendance.write')
  const today = dayjs().format('YYYY-MM-DD')
  const rosterQuery = useAttendanceDay(today)
  const table = useTableQuery('employee_name')
  const [filter, setFilter] = useState<AttendanceFilter | null>(null)
  const items = rosterQuery.data?.items ?? []

  const counts = {
    present: items.filter((item) => item.status === 'present').length,
    half_day: items.filter((item) => item.status === 'half_day').length,
    absent: items.filter((item) => item.status === 'absent').length,
    leave: items.filter((item) => item.status === 'leave').length,
    unmarked: items.filter((item) => item.status === null).length,
  }
  const marked = items.length - counts.unmarked
  const markedPct = items.length === 0 ? 0 : Math.round((marked / items.length) * 100)
  const teamMinutes = items.reduce((total, item) => total + workedMinutes(item.spans), 0)
  const filters: {
    key: AttendanceFilter
    label: string
    value: number
    color: 'success' | 'warning' | 'error' | 'info' | 'default'
  }[] = [
    { key: 'present', label: 'Present', value: counts.present, color: 'success' },
    { key: 'half_day', label: 'Half day', value: counts.half_day, color: 'warning' },
    { key: 'absent', label: 'Absent', value: counts.absent, color: 'error' },
    { key: 'leave', label: 'Leave', value: counts.leave, color: 'info' },
    { key: 'unmarked', label: 'Not marked', value: counts.unmarked, color: 'default' },
  ]
  const stillIn = items.filter((item) => item.spans.some((span) => span.out_time === null))
  const filtered = items.filter((item) => {
    if (filter === 'unmarked') return item.status === null
    if (filter) return item.status === filter
    return true
  })
  const searched = filtered.filter((item) =>
    item.employee_name.toLowerCase().includes(table.query.search.toLowerCase()),
  )
  const direction = table.query.sortOrder === 'asc' ? 1 : -1
  const sorted = [...searched].sort(
    (left, right) =>
      sortValue(left, table.query.sortField).localeCompare(sortValue(right, table.query.sortField)) * direction,
  )
  const start = (table.query.page - 1) * table.query.pageSize
  const rows = sorted.slice(start, start + table.query.pageSize)

  function selectFilter(key: AttendanceFilter | null) {
    setFilter((current) => (key === null || current === key ? null : key))
    table.onChange({ page: 1 })
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Typography variant="h5">Today</Typography>
          <Typography color="text.secondary">{dayjs().format('dddd, D MMM YYYY')}</Typography>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Button variant="outlined" className="w-full sm:w-auto" onClick={() => navigate('/attendance?view=week')}>
            Week
          </Button>
          <Button variant="contained" className="w-full sm:w-auto" onClick={() => navigate(`/attendance?date=${today}`)}>
            {canMark ? 'Mark attendance' : 'Timesheet'}
          </Button>
        </div>
      </div>
      {rosterQuery.isPending ? (
        <div className="flex justify-center p-8">
          <CircularProgress />
        </div>
      ) : null}
      {rosterQuery.isError ? <Alert severity="error">{rosterQuery.error.message}</Alert> : null}
      {rosterQuery.isSuccess ? (
        <>
          <div className="grid grid-cols-3 gap-3">
            <Card className="overflow-hidden border border-slate-200">
              <div className="flex h-full">
                <div className="w-1 shrink-0 bg-blue-500" />
                <div className="flex min-w-0 flex-1 flex-col gap-1 p-3 sm:p-4">
                  <Typography variant="body2" color="text.secondary">
                    Marked
                  </Typography>
                  <Typography variant="h5">
                    {marked} of {items.length}
                  </Typography>
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                    <div className="h-full rounded-full bg-blue-500" style={{ width: `${markedPct}%` }} />
                  </div>
                </div>
              </div>
            </Card>
            <Card className="overflow-hidden border border-slate-200">
              <div className="flex h-full">
                <div className="w-1 shrink-0 bg-emerald-500" />
                <div className="flex min-w-0 flex-1 flex-col gap-1 p-3 sm:p-4">
                  <Typography variant="body2" color="text.secondary">
                    Hours
                  </Typography>
                  <Typography variant="h5">{formatHours(teamMinutes)}</Typography>
                </div>
              </div>
            </Card>
            <Card className="overflow-hidden border border-slate-200">
              <div className="flex h-full">
                <div className={`w-1 shrink-0 ${stillIn.length > 0 ? 'bg-amber-500' : 'bg-slate-300'}`} />
                <div className="flex min-w-0 flex-1 flex-col gap-1 p-3 sm:p-4">
                  <Typography variant="body2" color="text.secondary">
                    Still in
                  </Typography>
                  <Typography variant="h5" className={stillIn.length > 0 ? 'text-amber-700' : ''}>
                    {stillIn.length}
                  </Typography>
                </div>
              </div>
            </Card>
          </div>
          {stillIn.length > 0 ? (
            <Alert severity="warning">Still in: {stillIn.map((item) => item.employee_name).join(', ')}</Alert>
          ) : null}
          <div className="flex flex-wrap gap-2">
            <Chip
              label="All"
              color="primary"
              variant={filter === null ? 'filled' : 'outlined'}
              onClick={() => selectFilter(null)}
              clickable
            />
            {filters.map((item) => (
              <Chip
                key={item.key}
                label={`${item.label} ${item.value}`}
                color={item.color}
                variant={filter === item.key ? 'filled' : 'outlined'}
                onClick={() => selectFilter(item.key)}
                clickable
              />
            ))}
          </div>
          <DataTable
            columns={columns}
            rows={rows}
            rowKey={(row) => row.employee_id}
            total={sorted.length}
            page={table.query.page}
            pageSize={table.query.pageSize}
            search={table.search}
            sortField={table.query.sortField}
            sortOrder={table.query.sortOrder}
            searchPlaceholder="Employee name"
            emptyText={table.query.search || filter ? 'No matching employees' : 'No employees yet'}
            onSearch={table.onSearch}
            onChange={table.onChange}
            onRowClick={() => navigate(`/attendance?date=${today}`)}
          />
        </>
      ) : null}
    </div>
  )
}

export function DashboardPage() {
  const session = useSession()
  if (session.isPending) {
    return (
      <div className="flex justify-center p-8">
        <CircularProgress />
      </div>
    )
  }
  if (session.data?.customer_id) return <CustomerDashboardPage />
  if (session.data?.permissions.includes('attendance.read')) return <TeamDashboard />
  return <EmployeeDashboard />
}

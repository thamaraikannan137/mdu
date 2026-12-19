import { useEffect, useState } from 'react'
import Alert from '@mui/material/Alert'
import CircularProgress from '@mui/material/CircularProgress'
import IconButton from '@mui/material/IconButton'
import InputAdornment from '@mui/material/InputAdornment'
import Table from '@mui/material/Table'
import TableBody from '@mui/material/TableBody'
import TableCell from '@mui/material/TableCell'
import TableHead from '@mui/material/TableHead'
import TablePagination from '@mui/material/TablePagination'
import TableRow from '@mui/material/TableRow'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft'
import ChevronRightIcon from '@mui/icons-material/ChevronRight'
import SearchIcon from '@mui/icons-material/Search'
import type { AttendanceRangeDay, AttendanceRangeItem, AttendanceStatus } from '@/features/attendance/attendanceApi'
import { formatSpans, initials } from '@/features/attendance/attendanceFormat'
import { useAttendanceRange } from '@/features/attendance/useAttendance'
import { useIsMobile } from '@/hooks/useIsMobile'
import { dayjs } from '@/utils/dayjs'
import type { Dayjs } from 'dayjs'

type MarkTone = AttendanceStatus | 'unmarked'

const tone: Record<MarkTone, string> = {
  present: 'bg-emerald-100 text-emerald-800 ring-1 ring-emerald-200',
  half_day: 'bg-amber-100 text-amber-900 ring-1 ring-amber-200',
  absent: 'bg-rose-100 text-rose-800 ring-1 ring-rose-200',
  leave: 'bg-sky-100 text-sky-800 ring-1 ring-sky-200',
  unmarked: 'border border-dashed border-slate-300 bg-white text-transparent',
}

const letter: Record<MarkTone, string> = {
  present: 'P',
  half_day: 'H',
  absent: 'A',
  leave: 'L',
  unmarked: '·',
}

const legend: { tone: MarkTone; label: string }[] = [
  { tone: 'present', label: 'Present' },
  { tone: 'half_day', label: 'Half day' },
  { tone: 'absent', label: 'Absent' },
  { tone: 'leave', label: 'Leave' },
  { tone: 'unmarked', label: 'Not marked' },
]

function startOfWeek(date: Dayjs): Dayjs {
  const day = date.day()
  return date.subtract(day === 0 ? 6 : day - 1, 'day').startOf('day')
}

function periodLabel(mode: 'week' | 'month', cursor: Dayjs): string {
  if (mode === 'month') return cursor.format('MMMM YYYY')
  const start = startOfWeek(cursor)
  const end = start.add(6, 'day')
  if (start.month() === end.month()) return `${start.format('D')}–${end.format('D MMM YYYY')}`
  return `${start.format('D MMM')}–${end.format('D MMM YYYY')}`
}

function periodDays(mode: 'week' | 'month', cursor: Dayjs): Dayjs[] {
  if (mode === 'week') {
    const start = startOfWeek(cursor)
    return Array.from({ length: 7 }, (_, index) => start.add(index, 'day'))
  }
  const start = cursor.startOf('month')
  return Array.from({ length: start.daysInMonth() }, (_, index) => start.add(index, 'day'))
}

export type AttendancePeriodViewProps = {
  mode: 'week' | 'month'
  onOpenDay: (date: string) => void
}

export function AttendancePeriodView({ mode, onOpenDay }: AttendancePeriodViewProps) {
  const [cursor, setCursor] = useState(() => dayjs().startOf('day'))
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)
  const isMobile = useIsMobile()
  const days = periodDays(mode, cursor)
  const start = days[0]?.format('YYYY-MM-DD') ?? ''
  const end = days[days.length - 1]?.format('YYYY-MM-DD') ?? ''
  const rangeQuery = useAttendanceRange(start, end, start !== '' && end !== '')
  const rangeReady = rangeQuery.data !== undefined && rangeQuery.data.start === start && rangeQuery.data.end === end
  const people = (rangeQuery.data?.items ?? []).filter((item) =>
    item.employee_name.toLowerCase().includes(search.trim().toLowerCase()),
  )
  const pageCount = Math.max(1, Math.ceil(people.length / pageSize))
  const safePage = Math.min(page, pageCount)
  const rows = people.slice((safePage - 1) * pageSize, safePage * pageSize)

  useEffect(() => {
    setPage(1)
  }, [mode, start, search])

  function move(direction: -1 | 1) {
    setCursor((current) => current.add(direction, mode))
    setPage(1)
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="flex w-full items-center sm:w-auto">
          <IconButton aria-label={mode === 'week' ? 'Previous week' : 'Previous month'} onClick={() => move(-1)}>
            <ChevronLeftIcon />
          </IconButton>
          <Typography className="min-w-0 flex-1 text-center text-sm font-semibold text-slate-900 sm:min-w-44">
            {periodLabel(mode, cursor)}
          </Typography>
          <IconButton aria-label={mode === 'week' ? 'Next week' : 'Next month'} onClick={() => move(1)}>
            <ChevronRightIcon />
          </IconButton>
        </div>
        <TextField
          size="small"
          value={search}
          placeholder="Search employees"
          onChange={(event) => setSearch(event.target.value)}
          className="w-full lg:max-w-xs"
          slotProps={{
            htmlInput: { 'aria-label': 'Search employees' },
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon fontSize="small" />
                </InputAdornment>
              ),
            },
          }}
        />
      </div>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        {legend.map((item) => (
          <span key={item.tone} className="inline-flex items-center gap-1.5 text-xs text-slate-600">
            <span className={`inline-flex h-5 w-5 items-center justify-center rounded text-[11px] font-semibold ${tone[item.tone]}`}>
              {item.tone === 'unmarked' ? '' : letter[item.tone]}
            </span>
            {item.label}
          </span>
        ))}
      </div>
      {rangeQuery.isError ? <Alert severity="error">{rangeQuery.error.message}</Alert> : null}
      {!rangeReady && rangeQuery.isPending ? (
        <div className="flex justify-center p-8">
          <CircularProgress />
        </div>
      ) : null}
      {rangeReady && people.length === 0 ? (
        <Typography color="text.secondary">{search.trim() ? 'No matching employees' : 'No employees yet'}</Typography>
      ) : null}
      {rangeReady && people.length > 0 && isMobile ? (
        <div className="flex flex-col gap-3">
          <ul className="m-0 flex list-none flex-col gap-3 p-0">
            {rows.map((person) => (
              <PeriodCard key={person.employee_id} person={person} days={days} onOpenDay={onOpenDay} />
            ))}
          </ul>
          <TablePagination
            component="div"
            count={people.length}
            page={safePage - 1}
            rowsPerPage={pageSize}
            onPageChange={(_, nextPage) => setPage(nextPage + 1)}
            onRowsPerPageChange={(event) => {
              setPageSize(Number(event.target.value))
              setPage(1)
            }}
            rowsPerPageOptions={[10, 20, 50]}
          />
        </div>
      ) : null}
      {rangeReady && people.length > 0 && !isMobile ? (
        <RosterTable
          mode={mode}
          days={days}
          rows={rows}
          total={people.length}
          page={safePage}
          pageSize={pageSize}
          onOpenDay={onOpenDay}
          onPageChange={(nextPage) => setPage(nextPage)}
          onPageSizeChange={(nextSize) => {
            setPageSize(nextSize)
            setPage(1)
          }}
        />
      ) : null}
    </div>
  )
}

function PeriodCard({
  person,
  days,
  onOpenDay,
}: {
  person: AttendanceRangeItem
  days: Dayjs[]
  onOpenDay: (date: string) => void
}) {
  const today = dayjs().format('YYYY-MM-DD')
  const byDate = new Map(person.days.map((day) => [day.work_date, day]))
  return (
    <li className="rounded-[10px] border border-slate-200 bg-white p-4">
      <div className="mb-3 flex items-center gap-2.5">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xs font-semibold text-slate-700">
          {initials(person.employee_name)}
        </span>
        <Typography className="truncate font-medium text-slate-900">{person.employee_name}</Typography>
      </div>
      <div className="grid grid-cols-7 gap-1">
        {days.map((day) => {
          const key = day.format('YYYY-MM-DD')
          const mark = byDate.get(key)
          const status: MarkTone = mark?.status ?? 'unmarked'
          const times = mark ? formatSpans(mark.spans) : ''
          const statusLabel = legend.find((item) => item.tone === status)?.label ?? 'Not marked'
          const label = `${person.employee_name}, ${day.format('D MMM YYYY')}, ${statusLabel}${times && times !== '—' ? `, ${times}` : ''}`
          return (
            <button
              key={key}
              type="button"
              aria-label={label}
              title={label}
              onClick={() => onOpenDay(key)}
              className={`flex min-h-10 flex-col items-center justify-center rounded-md text-[11px] font-semibold ${tone[status]} ${
                key === today ? 'ring-2 ring-blue-500 ring-offset-1' : ''
              }`}
            >
              <span className="text-[10px] font-medium text-slate-500">{day.format('D')}</span>
              {status === 'unmarked' ? '' : letter[status]}
            </button>
          )
        })}
      </div>
    </li>
  )
}

function RosterTable({
  mode,
  days,
  rows,
  total,
  page,
  pageSize,
  onOpenDay,
  onPageChange,
  onPageSizeChange,
}: {
  mode: 'week' | 'month'
  days: Dayjs[]
  rows: AttendanceRangeItem[]
  total: number
  page: number
  pageSize: number
  onOpenDay: (date: string) => void
  onPageChange: (page: number) => void
  onPageSizeChange: (pageSize: number) => void
}) {
  const today = dayjs().format('YYYY-MM-DD')
  const tableMinWidth = mode === 'month' ? 'min-w-[1524px]' : 'min-w-[468px]'

  return (
    <div className="overflow-x-auto rounded-[10px] border border-slate-200 bg-white">
      <Table size="small" className={`w-full table-fixed ${tableMinWidth}`}>
        <TableHead>
          <TableRow>
            <TableCell className="sticky left-0 z-10 w-40 min-w-40 border-r border-slate-200 bg-[#fafafb] text-xs font-medium text-slate-500">
              Employee
            </TableCell>
            {days.map((day) => {
              const key = day.format('YYYY-MM-DD')
              const weekend = day.day() === 0 || day.day() === 6
              const isToday = key === today
              return (
                <TableCell
                  key={key}
                  align="center"
                  className={`w-11 min-w-11 !px-0 !py-2 ${weekend ? 'bg-slate-50' : 'bg-[#fafafb]'}`}
                >
                  <span className="block text-[10px] font-medium uppercase tracking-wide text-slate-400">
                    {day.format('dd')}
                  </span>
                  <span className={`text-sm font-semibold ${isToday ? 'text-blue-600' : 'text-slate-800'}`}>
                    {day.format('D')}
                  </span>
                </TableCell>
              )
            })}
          </TableRow>
        </TableHead>
        <TableBody>
          {rows.map((person) => {
            const byDate = new Map(person.days.map((day) => [day.work_date, day]))
            return (
              <TableRow key={person.employee_id} hover>
                <TableCell className="sticky left-0 z-10 border-r border-slate-200 bg-white">
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-slate-100 text-[11px] font-semibold text-slate-700">
                      {initials(person.employee_name)}
                    </span>
                    <span className="truncate font-medium">{person.employee_name}</span>
                  </div>
                </TableCell>
                {days.map((day) => {
                  const key = day.format('YYYY-MM-DD')
                  return (
                    <DayCell
                      key={key}
                      name={person.employee_name}
                      day={day}
                      mark={byDate.get(key)}
                      isToday={key === today}
                      onOpenDay={onOpenDay}
                    />
                  )
                })}
              </TableRow>
            )
          })}
        </TableBody>
      </Table>
      <TablePagination
        component="div"
        count={total}
        page={page - 1}
        rowsPerPage={pageSize}
        onPageChange={(_, nextPage) => onPageChange(nextPage + 1)}
        onRowsPerPageChange={(event) => onPageSizeChange(Number(event.target.value))}
        rowsPerPageOptions={[10, 20, 50]}
      />
    </div>
  )
}

function DayCell({
  name,
  day,
  mark,
  isToday,
  onOpenDay,
}: {
  name: string
  day: Dayjs
  mark: AttendanceRangeDay | undefined
  isToday: boolean
  onOpenDay: (date: string) => void
}) {
  const status: MarkTone = mark?.status ?? 'unmarked'
  const key = day.format('YYYY-MM-DD')
  const weekend = day.day() === 0 || day.day() === 6
  const times = mark ? formatSpans(mark.spans) : ''
  const statusLabel = legend.find((item) => item.tone === status)?.label ?? 'Not marked'
  const label = `${name}, ${day.format('D MMM YYYY')}, ${statusLabel}${times && times !== '—' ? `, ${times}` : ''}`

  return (
    <TableCell align="center" className={`w-11 min-w-11 !px-0 !py-1.5 ${weekend ? 'bg-slate-50' : 'bg-white'}`}>
      <button
        type="button"
        aria-label={label}
        title={label}
        onClick={() => onOpenDay(key)}
        className={`mx-auto flex h-8 w-8 items-center justify-center rounded-md text-xs font-semibold hover:brightness-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-blue-500 ${tone[status]} ${isToday ? 'ring-2 ring-blue-500 ring-offset-1' : ''}`}
      >
        {status === 'unmarked' ? '' : letter[status]}
      </button>
    </TableCell>
  )
}

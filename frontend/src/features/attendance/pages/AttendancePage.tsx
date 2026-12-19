import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import CircularProgress from '@mui/material/CircularProgress'
import InputAdornment from '@mui/material/InputAdornment'
import Table from '@mui/material/Table'
import TableBody from '@mui/material/TableBody'
import TableCell from '@mui/material/TableCell'
import TableHead from '@mui/material/TableHead'
import TableRow from '@mui/material/TableRow'
import TextField from '@mui/material/TextField'
import ToggleButton from '@mui/material/ToggleButton'
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup'
import Typography from '@mui/material/Typography'
import SearchIcon from '@mui/icons-material/Search'
import { AttendanceTimes } from '@/features/attendance/components/AttendanceTimes'
import { DayPicker } from '@/features/attendance/components/DayPicker'
import { WorkedCell } from '@/features/attendance/components/WorkedCell'
import {
  draftToSpans,
  formatSpans,
  initials,
  validateDraft,
  type Draft,
  type DraftSpan,
} from '@/features/attendance/attendanceFormat'
import type { AttendanceRosterItem, AttendanceStatus } from '@/features/attendance/attendanceApi'
import { useCan } from '@/features/auth/useSession'
import { StatusChip } from '@/components/ui/StatusChip/StatusChip'
import { AttendancePeriodView } from '@/features/attendance/components/AttendancePeriodView'
import { useAttendanceDay, useSaveAttendanceDay } from '@/features/attendance/useAttendance'
import { useIsMobile } from '@/hooks/useIsMobile'
import { dayjs } from '@/utils/dayjs'

type AttendanceView = 'today' | 'week' | 'month'

const statuses: { value: AttendanceStatus; label: string }[] = [
  { value: 'present', label: 'Present' },
  { value: 'half_day', label: 'Half day' },
  { value: 'absent', label: 'Absent' },
  { value: 'leave', label: 'Leave' },
]

function toDrafts(items: AttendanceRosterItem[]): Record<string, Draft> {
  const drafts: Record<string, Draft> = {}
  for (const item of items) {
    drafts[item.employee_id] = {
      status: item.status,
      spans: item.spans.map((span) => ({
        in_time: span.in_time.slice(0, 5),
        out_time: span.out_time ? span.out_time.slice(0, 5) : '',
      })),
    }
  }
  return drafts
}

function countStatus(items: AttendanceRosterItem[], drafts: Record<string, Draft>, status: AttendanceStatus | null) {
  return items.filter((item) => (drafts[item.employee_id]?.status ?? item.status) === status).length
}

function EmployeeMark({ name, unmarked }: { name: string; unmarked: boolean }) {
  return (
    <div className="flex min-w-0 items-center gap-2.5">
      <span
        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
          unmarked ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-700'
        }`}
      >
        {initials(name)}
      </span>
      <Typography className="truncate font-medium text-slate-900">{name}</Typography>
    </div>
  )
}

function StatusButtons({
  name,
  value,
  onChange,
}: {
  name: string
  value: AttendanceStatus | null
  onChange: (status: AttendanceStatus) => void
}) {
  return (
    <div role="group" aria-label={`Status for ${name}`} className="flex w-full flex-wrap gap-1 md:w-auto md:flex-nowrap">
      {statuses.map((status) => (
        <Button
          key={status.value}
          size="small"
          variant={value === status.value ? 'contained' : 'outlined'}
          color="inherit"
          className="flex-1 md:flex-none"
          onClick={() => onChange(status.value)}
        >
          {status.label}
        </Button>
      ))}
    </div>
  )
}

function DaySheet() {
  const [params, setParams] = useSearchParams()
  const workDate = params.get('date') ?? dayjs().format('YYYY-MM-DD')
  const rosterQuery = useAttendanceDay(workDate)
  const saveMutation = useSaveAttendanceDay()
  const [search, setSearch] = useState('')
  const [drafts, setDrafts] = useState<Record<string, Draft>>({})
  const [appliedAt, setAppliedAt] = useState(0)
  const [formError, setFormError] = useState<string | null>(null)
  const canMark = useCan('attendance.write')
  const canEditTimes = canMark || useCan('self.write')
  const isMobile = useIsMobile()

  useEffect(() => {
    const data = rosterQuery.data
    if (!data || data.work_date !== workDate || rosterQuery.dataUpdatedAt === appliedAt) return
    setDrafts(toDrafts(data.items))
    setAppliedAt(rosterQuery.dataUpdatedAt)
    setFormError(null)
  }, [appliedAt, rosterQuery.data, rosterQuery.dataUpdatedAt, workDate])

  const items = rosterQuery.data?.items ?? []
  const visible = items.filter((item) => item.employee_name.toLowerCase().includes(search.trim().toLowerCase()))
  const alertMessage = formError ?? (saveMutation.isError ? saveMutation.error.message : null)

  function touch() {
    setFormError(null)
    saveMutation.reset()
  }

  function setStatus(employeeId: string, status: AttendanceStatus) {
    setDrafts((current) => {
      const draft = current[employeeId]
      if (!draft) return current
      return {
        ...current,
        [employeeId]: {
          status,
          spans: status === 'absent' ? [] : draft.spans,
        },
      }
    })
    touch()
  }

  function setSpans(employeeId: string, spans: DraftSpan[]) {
    setDrafts((current) => {
      const draft = current[employeeId]
      if (!draft) return current
      return { ...current, [employeeId]: { ...draft, spans } }
    })
    touch()
  }

  function markAllPresent() {
    setDrafts((current) => {
      const next: Record<string, Draft> = {}
      for (const [employeeId, draft] of Object.entries(current)) {
        next[employeeId] = { ...draft, status: 'present' }
      }
      return next
    })
    touch()
  }

  function handleSave() {
    const marks = []
    for (const item of items) {
      const draft = drafts[item.employee_id]
      if (!draft || (draft.status === 'absent' && !canMark)) continue
      if (!draft || (draft.status === null && !canEditTimes)) continue
      if (canMark && draft.status === null) continue
      const status = draft.status ?? 'present'
      if (!canMark && draft.spans.length === 0) {
        setFormError('Add an in time')
        return
      }
      const next = { status, spans: status === 'absent' ? [] : draft.spans }
      const problem = validateDraft(next)
      if (problem) {
        setFormError(`${item.employee_name}: ${problem}`)
        return
      }
      marks.push({
        employee_id: item.employee_id,
        status,
        spans: status === 'absent' ? [] : draftToSpans(next.spans),
      })
    }
    if (marks.length === 0) {
      setFormError(canMark ? 'Mark at least one employee' : 'Add an in time')
      return
    }
    setFormError(null)
    saveMutation.mutate({ work_date: workDate, marks })
  }

  function changeDate(next: string) {
    setParams({ date: next })
    saveMutation.reset()
  }

  function timesBlock(item: AttendanceRosterItem, draft: Draft) {
    const unmarked = canMark && draft.status === null
    const showTimes = canMark ? draft.status !== null && draft.status !== 'absent' : draft.status !== 'absent'
    if (unmarked) {
      return (
        <Typography variant="body2" className="font-medium text-amber-800">
          Not marked yet. Pick a status
        </Typography>
      )
    }
    if (!canMark && draft.status !== 'absent' && canEditTimes) {
      return (
        <div className="flex flex-col gap-2">
          <Typography variant="body2" color="text.secondary">
            Add each in and out time. A day can have more than one pair.
          </Typography>
          <AttendanceTimes spans={draft.spans} onChange={(spans) => setSpans(item.employee_id, spans)} />
        </div>
      )
    }
    if (showTimes && canEditTimes) {
      return <AttendanceTimes spans={draft.spans} onChange={(spans) => setSpans(item.employee_id, spans)} />
    }
    if (!canEditTimes && item.status && item.status !== 'absent') {
      return (
        <Typography variant="body2" color="text.secondary">
          {formatSpans(item.spans)}
        </Typography>
      )
    }
    return (
      <Typography variant="body2" className="text-slate-500">
        —
      </Typography>
    )
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 xl:flex-row xl:items-center">
        <DayPicker date={workDate} onChange={changeDate} />
        {canMark ? (
          <TextField
            size="small"
            value={search}
            placeholder="Search employees"
            onChange={(event) => setSearch(event.target.value)}
            className="w-full xl:max-w-xs"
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
        ) : null}
        {canEditTimes ? (
          <div className="flex w-full flex-col gap-2 sm:flex-row xl:ml-auto xl:w-auto">
            {canMark ? (
              <Button
                variant="outlined"
                className="w-full sm:w-auto"
                disabled={items.length === 0}
                onClick={markAllPresent}
              >
                Mark all present
              </Button>
            ) : null}
            <Button
              variant="contained"
              className="w-full sm:w-auto"
              loading={saveMutation.isPending}
              disabled={items.length === 0 || rosterQuery.isPending}
              onClick={handleSave}
            >
              Save
            </Button>
          </div>
        ) : null}
      </div>
      {rosterQuery.isSuccess && items.length > 0 ? (
        <div className="flex flex-wrap gap-x-7 gap-y-2 px-0.5 text-[13px] text-slate-500">
          <span>
            <strong className="text-[15px] font-semibold tabular-nums text-slate-900">
              {countStatus(items, drafts, 'present')}
            </strong>{' '}
            present
          </span>
          <span>
            <strong className="text-[15px] font-semibold tabular-nums text-slate-900">
              {countStatus(items, drafts, 'half_day')}
            </strong>{' '}
            half day
          </span>
          <span>
            <strong className="text-[15px] font-semibold tabular-nums text-slate-900">
              {countStatus(items, drafts, 'absent')}
            </strong>{' '}
            absent
          </span>
          <span>
            <strong className="text-[15px] font-semibold tabular-nums text-slate-900">
              {countStatus(items, drafts, 'leave')}
            </strong>{' '}
            on leave
          </span>
          <span>
            <strong className="text-[15px] font-semibold tabular-nums text-amber-700">
              {countStatus(items, drafts, null)}
            </strong>{' '}
            not marked
          </span>
        </div>
      ) : null}
      {rosterQuery.isPending ? (
        <div className="flex justify-center p-8">
          <CircularProgress />
        </div>
      ) : null}
      {rosterQuery.isError ? <Alert severity="error">{rosterQuery.error.message}</Alert> : null}
      {alertMessage ? <Alert severity="error">{alertMessage}</Alert> : null}
      {saveMutation.isSuccess ? <Alert severity="success">Saved</Alert> : null}
      {rosterQuery.isSuccess && items.length === 0 ? (
        <Typography color="text.secondary">No employees yet</Typography>
      ) : null}
      {rosterQuery.isSuccess && items.length > 0 && visible.length === 0 ? (
        <Typography color="text.secondary">No matching employees</Typography>
      ) : null}
      {rosterQuery.isSuccess && visible.length > 0 && isMobile ? (
        <ul className="m-0 flex list-none flex-col gap-3 p-0">
          {visible.map((item) => {
            const draft = drafts[item.employee_id]
            if (!draft) return null
            const unmarked = canMark && draft.status === null
            return (
              <li
                key={item.employee_id}
                className={`rounded-[10px] border border-slate-200 p-4 ${unmarked ? 'bg-amber-50' : 'bg-white'}`}
              >
                <div className="flex flex-col gap-1">
                  <EmployeeMark name={item.employee_name} unmarked={unmarked} />
                  <WorkedCell
                    spans={draft.spans}
                    empty={draft.status === null || draft.status === 'absent' || draft.status === 'leave'}
                  />
                </div>
                <div className="mt-3">
                  {canMark ? (
                    <StatusButtons
                      name={item.employee_name}
                      value={draft.status}
                      onChange={(status) => setStatus(item.employee_id, status)}
                    />
                  ) : (
                    <StatusChip status={item.status} />
                  )}
                </div>
                <div className="mt-3">{timesBlock(item, draft)}</div>
              </li>
            )
          })}
        </ul>
      ) : null}
      {rosterQuery.isSuccess && visible.length > 0 && !isMobile ? (
        <div className="overflow-x-auto rounded-[10px] border border-slate-200 bg-white">
          <Table>
            <TableHead>
              <TableRow>
                <TableCell className="bg-[#fafafb] text-xs font-medium text-slate-500">Employee</TableCell>
                <TableCell className="bg-[#fafafb] text-xs font-medium text-slate-500">Status</TableCell>
                <TableCell className="bg-[#fafafb] text-xs font-medium text-slate-500">In – Out</TableCell>
                <TableCell align="right" className="bg-[#fafafb] text-xs font-medium text-slate-500">
                  Worked
                </TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {visible.map((item) => {
                const draft = drafts[item.employee_id]
                if (!draft) return null
                const unmarked = canMark && draft.status === null
                const rowClass = unmarked ? 'bg-amber-50' : undefined
                return (
                  <TableRow key={item.employee_id}>
                    <TableCell className={rowClass}>
                      <EmployeeMark name={item.employee_name} unmarked={unmarked} />
                    </TableCell>
                    <TableCell className={rowClass}>
                      {canMark ? (
                        <StatusButtons
                          name={item.employee_name}
                          value={draft.status}
                          onChange={(status) => setStatus(item.employee_id, status)}
                        />
                      ) : (
                        <StatusChip status={item.status} />
                      )}
                    </TableCell>
                    <TableCell className={rowClass}>{timesBlock(item, draft)}</TableCell>
                    <TableCell align="right" className={rowClass}>
                      <WorkedCell
                        spans={draft.spans}
                        empty={draft.status === null || draft.status === 'absent' || draft.status === 'leave'}
                      />
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </div>
      ) : null}
    </div>
  )
}

export function AttendancePage() {
  const [params, setParams] = useSearchParams()
  const viewParam = params.get('view')
  const view: AttendanceView = viewParam === 'week' || viewParam === 'month' ? viewParam : 'today'
  const workDate = params.get('date') ?? dayjs().format('YYYY-MM-DD')
  const subtitle =
    view === 'today'
      ? dayjs(workDate).format('dddd, D MMMM YYYY')
      : view === 'week'
        ? 'Week view'
        : 'Month view'

  function setView(next: AttendanceView) {
    if (next === 'today') {
      setParams({ date: dayjs().format('YYYY-MM-DD') })
      return
    }
    setParams({ view: next })
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <Typography variant="h5" className="font-semibold tracking-tight text-slate-900">
            Attendance
          </Typography>
          <Typography variant="body2" className="mt-1 text-slate-500">
            {subtitle}
          </Typography>
        </div>
        <ToggleButtonGroup
          exclusive
          size="small"
          value={view}
          aria-label="Range"
          onChange={(_, value) => {
            if (value === 'today' || value === 'week' || value === 'month') setView(value)
          }}
          className="w-full sm:w-auto"
        >
          <ToggleButton value="today" className="flex-1">
            Today
          </ToggleButton>
          <ToggleButton value="week" className="flex-1">
            Week
          </ToggleButton>
          <ToggleButton value="month" className="flex-1">
            Month
          </ToggleButton>
        </ToggleButtonGroup>
      </div>
      {view === 'today' ? (
        <DaySheet />
      ) : (
        <AttendancePeriodView mode={view} onOpenDay={(date) => setParams({ date })} />
      )}
    </div>
  )
}

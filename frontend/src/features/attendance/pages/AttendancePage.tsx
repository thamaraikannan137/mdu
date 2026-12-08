import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import CircularProgress from '@mui/material/CircularProgress'
import TextField from '@mui/material/TextField'
import ToggleButton from '@mui/material/ToggleButton'
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup'
import Typography from '@mui/material/Typography'
import { DatePicker } from '@mui/x-date-pickers/DatePicker'
import { AttendanceTimes } from '@/features/attendance/components/AttendanceTimes'
import {
  draftToSpans,
  formatSpans,
  validateDraft,
  type Draft,
  type DraftSpan,
} from '@/features/attendance/attendanceFormat'
import type { AttendanceRosterItem, AttendanceStatus } from '@/features/attendance/attendanceApi'
import { useCan } from '@/features/auth/useSession'
import { StatusChip } from '@/components/ui/StatusChip/StatusChip'
import { AttendancePeriodView } from '@/features/attendance/components/AttendancePeriodView'
import { useAttendanceDay, useSaveAttendanceDay } from '@/features/attendance/useAttendance'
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

function isStatus(value: unknown): value is AttendanceStatus {
  return value === 'present' || value === 'half_day' || value === 'absent' || value === 'leave'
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

  return (
    <div className="flex flex-col gap-4">
      {canEditTimes ? (
        <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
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
      <div className="flex flex-col gap-3 sm:flex-row">
        <DatePicker
          label="Date"
          value={dayjs(workDate)}
          onChange={(value) => {
            if (!value) return
            setParams({ date: value.format('YYYY-MM-DD') })
            saveMutation.reset()
          }}
          slotProps={{ textField: { size: 'small' } }}
          className="w-full sm:w-56"
        />
        {canMark ? (
          <TextField
            label="Search"
            size="small"
            value={search}
            placeholder="Employee name"
            onChange={(event) => setSearch(event.target.value)}
            className="w-full md:max-w-xs"
          />
        ) : null}
      </div>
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
      {rosterQuery.isSuccess ? (
        <div className="flex flex-col gap-3">
          {visible.map((item) => {
            const draft = drafts[item.employee_id]
            if (!draft) return null
            return (
              <article key={item.employee_id} className="rounded-lg border border-slate-200 bg-white p-4">
                <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                  <Typography variant="subtitle1">{item.employee_name}</Typography>
                  {canMark ? (
                    <ToggleButtonGroup
                      exclusive
                      size="small"
                      value={draft.status}
                      onChange={(_, value) => {
                        if (isStatus(value)) setStatus(item.employee_id, value)
                      }}
                      className="w-full md:w-auto"
                    >
                      {statuses.map((status) => (
                        <ToggleButton key={status.value} value={status.value} className="flex-1 md:flex-none">
                          {status.label}
                        </ToggleButton>
                      ))}
                    </ToggleButtonGroup>
                  ) : (
                    <StatusChip status={item.status} />
                  )}
                </div>
                {canMark && draft.status === null ? (
                  <Typography variant="body2" color="text.secondary" className="mt-3">
                    Not marked
                  </Typography>
                ) : null}
                {!canMark && draft.status !== 'absent' ? (
                  <Typography variant="body2" color="text.secondary" className="mt-3">
                    Add each in and out time. A day can have more than one pair.
                  </Typography>
                ) : null}
                {(canMark ? draft.status !== null && draft.status !== 'absent' : draft.status !== 'absent') ? (
                  <div className="mt-3">
                    <AttendanceTimes spans={draft.spans} onChange={(spans) => setSpans(item.employee_id, spans)} />
                  </div>
                ) : null}
                {!canEditTimes && item.status && item.status !== 'absent' ? (
                  <Typography variant="body2" color="text.secondary" className="mt-3">
                    {formatSpans(item.spans)}
                  </Typography>
                ) : null}
              </article>
            )
          })}
        </div>
      ) : null}
    </div>
  )
}

export function AttendancePage() {
  const [params, setParams] = useSearchParams()
  const viewParam = params.get('view')
  const view: AttendanceView = viewParam === 'week' || viewParam === 'month' ? viewParam : 'today'

  function setView(next: AttendanceView) {
    if (next === 'today') {
      setParams({ date: dayjs().format('YYYY-MM-DD') })
      return
    }
    setParams({ view: next })
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Typography variant="h5">Attendance</Typography>
        <ToggleButtonGroup
          exclusive
          size="small"
          value={view}
          aria-label="Attendance view"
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

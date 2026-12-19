import { useState } from 'react'
import Alert from '@mui/material/Alert'
import CircularProgress from '@mui/material/CircularProgress'
import Typography from '@mui/material/Typography'
import { MonthPicker } from '@/components/ui/MonthPicker/MonthPicker'
import { usePortalNotes } from '@/features/portal/usePortal'
import { dayjs } from '@/utils/dayjs'

export function PortalNotesPage() {
  const currentMonth = dayjs().format('YYYY-MM')
  const [month, setMonth] = useState(currentMonth)
  const notesQuery = usePortalNotes(month)

  return (
    <div className="flex w-full flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Typography variant="h5">Monthly notes</Typography>
        <MonthPicker month={month} onChange={setMonth} />
      </div>
      {notesQuery.isPending ? (
        <div className="flex justify-center p-8">
          <CircularProgress />
        </div>
      ) : null}
      {notesQuery.isError ? <Alert severity="error">{notesQuery.error.message}</Alert> : null}
      {notesQuery.isSuccess ? (
        <div className="rounded-lg border border-slate-200 bg-white p-4">
          {notesQuery.data.body ? (
            <Typography className="whitespace-pre-wrap break-words">{notesQuery.data.body}</Typography>
          ) : (
            <Typography color="text.secondary">No notes for this month</Typography>
          )}
        </div>
      ) : null}
    </div>
  )
}

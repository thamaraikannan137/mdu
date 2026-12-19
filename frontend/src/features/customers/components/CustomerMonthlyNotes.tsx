import { useState } from 'react'
import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import CircularProgress from '@mui/material/CircularProgress'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { MonthPicker } from '@/components/ui/MonthPicker/MonthPicker'
import { useCustomerNotes, useSaveCustomerNotes } from '@/features/customers/useCustomers'
import { dayjs } from '@/utils/dayjs'

export function CustomerMonthlyNotes({ customerId, canWrite }: { customerId: string; canWrite: boolean }) {
  const currentMonth = dayjs().format('YYYY-MM')
  const [month, setMonth] = useState(currentMonth)
  const notesQuery = useCustomerNotes(customerId, month)
  const saveNotes = useSaveCustomerNotes(customerId, month)
  const [draft, setDraft] = useState('')
  const [loadedKey, setLoadedKey] = useState('')
  const noteKey = `${customerId}:${month}:${notesQuery.dataUpdatedAt}`

  if (notesQuery.isSuccess && noteKey !== loadedKey) {
    setLoadedKey(noteKey)
    setDraft(notesQuery.data.body ?? '')
  }

  return (
    <section className="flex flex-col gap-3">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Typography variant="body1">Monthly notes</Typography>
        <MonthPicker month={month} onChange={setMonth} />
      </div>
      {notesQuery.isPending ? (
        <div className="flex justify-center p-8">
          <CircularProgress />
        </div>
      ) : null}
      {notesQuery.isError ? <Alert severity="error">{notesQuery.error.message}</Alert> : null}
      {notesQuery.isSuccess ? (
        <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4">
          {saveNotes.isError ? <Alert severity="error">{saveNotes.error.message}</Alert> : null}
          {canWrite ? (
            <>
              <TextField
                label="Notes for this month"
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                multiline
                minRows={4}
                fullWidth
                slotProps={{ htmlInput: { maxLength: 2000 } }}
              />
              <Button
                variant="contained"
                className="w-full sm:w-auto"
                loading={saveNotes.isPending}
                onClick={() => saveNotes.mutate(draft)}
              >
                Save notes
              </Button>
            </>
          ) : notesQuery.data.body ? (
            <Typography className="whitespace-pre-wrap break-words">{notesQuery.data.body}</Typography>
          ) : (
            <Typography color="text.secondary">No notes for this month</Typography>
          )}
        </div>
      ) : null}
    </section>
  )
}

import { useState } from 'react'
import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import Chip from '@mui/material/Chip'
import CircularProgress from '@mui/material/CircularProgress'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import IconButton from '@mui/material/IconButton'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import DeleteOutlinedIcon from '@mui/icons-material/DeleteOutlined'
import { DatePicker } from '@mui/x-date-pickers/DatePicker'
import { MonthPicker } from '@/components/ui/MonthPicker/MonthPicker'
import type { PaymentReminder, PaymentRequest } from '@/features/customers/customerApi'
import {
  useCreateCustomerPaymentRequest,
  useCustomerPaymentRequests,
  useDeleteCustomerPaymentRequest,
  useSendCustomerPaymentReminder,
  useUpdateCustomerPaymentRequest,
} from '@/features/customers/useCustomers'
import { formatRupees, rupeesToPaise } from '@/features/money/moneyApi'
import { dayjs } from '@/utils/dayjs'

function whatsappHref(phone: string | null, message: string): string | null {
  if (!phone) return null
  const digits = phone.replace(/\D/g, '')
  if (digits.length < 10) return null
  const number = digits.length === 10 ? `91${digits}` : digits
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`
}

function monthLabel(month: string): string {
  return dayjs(`${month}-01`).format('MMMM YYYY')
}

export function CustomerPaymentRequests({
  customerId,
  canWrite,
}: {
  customerId: string
  canWrite: boolean
}) {
  const currentMonth = dayjs().format('YYYY-MM')
  const requestsQuery = useCustomerPaymentRequests(customerId)
  const createRequest = useCreateCustomerPaymentRequest(customerId)
  const updateRequest = useUpdateCustomerPaymentRequest(customerId)
  const sendReminder = useSendCustomerPaymentReminder(customerId)
  const deleteRequest = useDeleteCustomerPaymentRequest(customerId)
  const [adding, setAdding] = useState(false)
  const [month, setMonth] = useState(currentMonth)
  const [rupees, setRupees] = useState('')
  const [dueOn, setDueOn] = useState('')
  const [note, setNote] = useState('')
  const [formError, setFormError] = useState<string | null>(null)
  const [reminder, setReminder] = useState<PaymentReminder | null>(null)
  const [copied, setCopied] = useState(false)
  const items = requestsQuery.data?.items ?? []
  const pendingItems = items.filter((item) => item.status === 'pending')
  const paidItems = items.filter((item) => item.status === 'paid')

  function resetForm() {
    setMonth(currentMonth)
    setRupees('')
    setDueOn('')
    setNote('')
    setFormError(null)
    createRequest.reset()
  }

  function submit() {
    const amount = rupeesToPaise(rupees)
    if (amount === null) {
      setFormError('Enter an amount in rupees')
      return
    }
    createRequest.mutate(
      {
        month,
        amount_paise: amount,
        due_on: dueOn === '' ? null : dueOn,
        note: note.trim() === '' ? null : note.trim(),
      },
      {
        onSuccess() {
          resetForm()
          setAdding(false)
        },
      },
    )
  }

  async function copyMessage() {
    if (!reminder) return
    await navigator.clipboard.writeText(reminder.message)
    setCopied(true)
  }

  return (
    <section className="flex flex-col gap-3">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Typography variant="body1">Payment pending</Typography>
        {canWrite ? (
          <Button
            variant="contained"
            className="w-full sm:w-auto"
            onClick={() => {
              resetForm()
              setAdding(true)
            }}
          >
            Mark payment pending
          </Button>
        ) : null}
      </div>
      {requestsQuery.isPending ? (
        <div className="flex justify-center p-8">
          <CircularProgress />
        </div>
      ) : null}
      {requestsQuery.isError ? <Alert severity="error">{requestsQuery.error.message}</Alert> : null}
      {requestsQuery.isSuccess && items.length === 0 ? (
        <Typography color="text.secondary">No pending or paid payment requests</Typography>
      ) : null}
      {pendingItems.length > 0 ? (
        <ul className="m-0 flex list-none flex-col gap-3 p-0">
          {pendingItems.map((item) => (
            <PaymentRequestCard
              key={item.id}
              item={item}
              canWrite={canWrite}
              reminding={sendReminder.isPending}
              updating={updateRequest.isPending}
              deleting={deleteRequest.isPending}
              onRemind={() => {
                sendReminder.mutate(item.id, {
                  onSuccess(result) {
                    setCopied(false)
                    setReminder(result)
                  },
                })
              }}
              onPaid={() => updateRequest.mutate({ requestId: item.id, status: 'paid' })}
              onDelete={() => deleteRequest.mutate(item.id)}
            />
          ))}
        </ul>
      ) : null}
      {sendReminder.isError ? <Alert severity="error">{sendReminder.error.message}</Alert> : null}
      {updateRequest.isError ? <Alert severity="error">{updateRequest.error.message}</Alert> : null}
      {deleteRequest.isError ? <Alert severity="error">{deleteRequest.error.message}</Alert> : null}
      {paidItems.length > 0 ? (
        <div className="flex flex-col gap-3">
          <Typography variant="body2" color="text.secondary">
            Paid
          </Typography>
          <ul className="m-0 flex list-none flex-col gap-3 p-0">
            {paidItems.map((item) => (
              <PaymentRequestCard
                key={item.id}
                item={item}
                canWrite={canWrite}
                reminding={false}
                updating={updateRequest.isPending}
                deleting={deleteRequest.isPending}
                onRemind={() => undefined}
                onPaid={() => undefined}
                onDelete={() => deleteRequest.mutate(item.id)}
              />
            ))}
          </ul>
        </div>
      ) : null}
      <Dialog
        open={adding}
        onClose={() => {
          if (!createRequest.isPending) setAdding(false)
        }}
        fullWidth
      >
        <DialogTitle>Mark payment pending</DialogTitle>
        <DialogContent className="flex flex-col gap-3 pt-2">
          {formError ? <Alert severity="error">{formError}</Alert> : null}
          {createRequest.isError ? <Alert severity="error">{createRequest.error.message}</Alert> : null}
          <MonthPicker month={month} onChange={setMonth} />
          <TextField
            label="Amount (₹)"
            value={rupees}
            onChange={(event) => setRupees(event.target.value)}
            fullWidth
            inputMode="decimal"
          />
          <DatePicker
            label="Due date"
            value={dueOn === '' ? null : dayjs(dueOn)}
            onChange={(value) => setDueOn(value?.isValid() ? value.format('YYYY-MM-DD') : '')}
            slotProps={{ textField: { fullWidth: true } }}
          />
          <TextField
            label="Note"
            value={note}
            onChange={(event) => setNote(event.target.value)}
            fullWidth
            multiline
            minRows={2}
            slotProps={{ htmlInput: { maxLength: 500 } }}
          />
        </DialogContent>
        <DialogActions className="flex flex-col gap-2 px-4 pb-4 sm:flex-row">
          <Button
            variant="text"
            className="w-full sm:w-auto"
            disabled={createRequest.isPending}
            onClick={() => setAdding(false)}
          >
            Cancel
          </Button>
          <Button variant="contained" className="w-full sm:w-auto" loading={createRequest.isPending} onClick={submit}>
            Save pending payment
          </Button>
        </DialogActions>
      </Dialog>
      <Dialog
        open={reminder !== null}
        onClose={() => setReminder(null)}
        fullWidth
      >
        <DialogTitle>Payment reminder</DialogTitle>
        <DialogContent className="flex flex-col gap-3">
          {reminder ? (
            <>
              <Typography className="whitespace-pre-wrap break-words">{reminder.message}</Typography>
              <Typography variant="body2" color="text.secondary">
                The customer can see this pending payment after they sign in.
              </Typography>
            </>
          ) : null}
        </DialogContent>
        <DialogActions className="flex flex-col gap-2 px-4 pb-4 sm:flex-row sm:flex-wrap">
          <Button variant="text" className="w-full sm:w-auto" onClick={() => setReminder(null)}>
            Close
          </Button>
          <Button variant="outlined" className="w-full sm:w-auto" onClick={() => void copyMessage()}>
            {copied ? 'Copied' : 'Copy message'}
          </Button>
          {reminder?.email ? (
            <Button
              variant="outlined"
              className="w-full sm:w-auto"
              href={`mailto:${reminder.email}?subject=${encodeURIComponent('Payment pending')}&body=${encodeURIComponent(reminder.message)}`}
            >
              Email
            </Button>
          ) : null}
          {reminder && whatsappHref(reminder.phone, reminder.message) ? (
            <Button
              variant="contained"
              className="w-full sm:w-auto"
              href={whatsappHref(reminder.phone, reminder.message) ?? undefined}
            >
              WhatsApp
            </Button>
          ) : null}
        </DialogActions>
      </Dialog>
    </section>
  )
}

function PaymentRequestCard({
  item,
  canWrite,
  reminding,
  updating,
  deleting,
  onRemind,
  onPaid,
  onDelete,
}: {
  item: PaymentRequest
  canWrite: boolean
  reminding: boolean
  updating: boolean
  deleting: boolean
  onRemind: () => void
  onPaid: () => void
  onDelete: () => void
}) {
  return (
    <li className="rounded-lg border border-slate-200 bg-white p-4">
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <Typography variant="body1">{formatRupees(item.amount_paise)}</Typography>
          <Chip
            size="small"
            label={item.status === 'pending' ? 'Pending' : 'Paid'}
            color={item.status === 'pending' ? 'warning' : 'success'}
          />
        </div>
        <Typography variant="body2" color="text.secondary">
          {monthLabel(item.month)}
          {item.due_on ? ` · Due ${dayjs(item.due_on).format('D MMM YYYY')}` : ''}
        </Typography>
        {item.note ? <Typography className="whitespace-pre-wrap break-words">{item.note}</Typography> : null}
        {item.last_reminded_at ? (
          <Typography variant="body2" color="text.secondary">
            Reminder sent {item.reminder_count} {item.reminder_count === 1 ? 'time' : 'times'} · last{' '}
            {dayjs(item.last_reminded_at).format('D MMM YYYY, h:mm A')}
          </Typography>
        ) : item.status === 'pending' ? (
          <Typography variant="body2" color="text.secondary">
            No reminder sent yet
          </Typography>
        ) : null}
        {canWrite ? (
          <div className="flex flex-col gap-2 sm:flex-row">
            {item.status === 'pending' ? (
              <>
                <Button variant="contained" className="w-full sm:w-auto" loading={reminding} onClick={onRemind}>
                  Send reminder
                </Button>
                <Button variant="outlined" className="w-full sm:w-auto" disabled={updating} onClick={onPaid}>
                  Mark paid
                </Button>
              </>
            ) : null}
            <IconButton aria-label="Delete payment request" color="error" disabled={deleting} onClick={onDelete}>
              <DeleteOutlinedIcon />
            </IconButton>
          </div>
        ) : null}
      </div>
    </li>
  )
}

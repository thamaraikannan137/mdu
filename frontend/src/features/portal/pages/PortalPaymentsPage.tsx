import Alert from '@mui/material/Alert'
import Chip from '@mui/material/Chip'
import CircularProgress from '@mui/material/CircularProgress'
import Typography from '@mui/material/Typography'
import { usePortalPayments } from '@/features/portal/usePortal'
import { formatRupees } from '@/features/money/moneyApi'
import { dayjs } from '@/utils/dayjs'

export function PortalPaymentsPage() {
  const paymentsQuery = usePortalPayments()
  const items = paymentsQuery.data?.items ?? []
  const pending = items.filter((item) => item.status === 'pending')
  const paid = items.filter((item) => item.status === 'paid')

  return (
    <div className="flex w-full flex-col gap-4">
      <Typography variant="h5">Payments</Typography>
      {paymentsQuery.isPending ? (
        <div className="flex justify-center p-8">
          <CircularProgress />
        </div>
      ) : null}
      {paymentsQuery.isError ? <Alert severity="error">{paymentsQuery.error.message}</Alert> : null}
      {paymentsQuery.isSuccess && items.length === 0 ? (
        <Typography color="text.secondary">No payment pending</Typography>
      ) : null}
      {pending.length > 0 ? (
        <div className="flex flex-col gap-3">
          <Alert severity="warning">Payment pending. Please complete the amount below.</Alert>
          <ul className="m-0 flex list-none flex-col gap-3 p-0">
            {pending.map((item) => (
              <li key={item.id} className="rounded-lg border border-slate-200 bg-white p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <Typography variant="body1">{formatRupees(item.amount_paise)}</Typography>
                  <Chip size="small" label="Pending" color="warning" />
                </div>
                <Typography variant="body2" color="text.secondary" className="mt-1">
                  {dayjs(`${item.month}-01`).format('MMMM YYYY')}
                  {item.due_on ? ` · Due ${dayjs(item.due_on).format('D MMM YYYY')}` : ''}
                </Typography>
                {item.note ? (
                  <Typography className="mt-2 whitespace-pre-wrap break-words">{item.note}</Typography>
                ) : null}
                {item.last_reminded_at ? (
                  <Typography variant="body2" color="text.secondary" className="mt-2">
                    Reminder received {dayjs(item.last_reminded_at).format('D MMM YYYY')}
                  </Typography>
                ) : null}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      {paid.length > 0 ? (
        <div className="flex flex-col gap-3">
          <Typography variant="body1">Paid</Typography>
          <ul className="m-0 flex list-none flex-col gap-3 p-0">
            {paid.map((item) => (
              <li key={item.id} className="rounded-lg border border-slate-200 bg-white p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <Typography variant="body1">{formatRupees(item.amount_paise)}</Typography>
                  <Chip size="small" label="Paid" color="success" />
                </div>
                <Typography variant="body2" color="text.secondary" className="mt-1">
                  {dayjs(`${item.month}-01`).format('MMMM YYYY')}
                </Typography>
                {item.note ? (
                  <Typography className="mt-2 whitespace-pre-wrap break-words">{item.note}</Typography>
                ) : null}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  )
}

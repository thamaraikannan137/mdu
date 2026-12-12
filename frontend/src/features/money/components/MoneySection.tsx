import { useState } from 'react'
import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import CircularProgress from '@mui/material/CircularProgress'
import IconButton from '@mui/material/IconButton'
import MenuItem from '@mui/material/MenuItem'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import DeleteOutlinedIcon from '@mui/icons-material/DeleteOutlined'
import EditOutlinedIcon from '@mui/icons-material/EditOutlined'
import { DatePicker } from '@mui/x-date-pickers/DatePicker'
import { useCustomers } from '@/features/customers/useCustomers'
import {
  categoryOptions,
  formatRupees,
  kindLabel,
  paiseToInput,
  paymentModeLabel,
  paymentModes,
  rupeesToPaise,
  type MoneyEntry,
  type MoneyEntryInput,
  type MoneyKind,
} from '@/features/money/moneyApi'
import { useCreateMoney, useDeleteMoney, useMoney, useUpdateMoney } from '@/features/money/useMoney'
import { dayjs } from '@/utils/dayjs'

type Draft = {
  kind: MoneyKind
  customer_id: string
  spent_on: string
  rupees: string
  category: string
  payment_mode: string
  description: string
  party: string
}

const openKinds: MoneyKind[] = ['purchase', 'client', 'income']
const customerKinds: MoneyKind[] = ['client', 'income']

function emptyDraft(month: string, customerId: string): Draft {
  const today = dayjs().format('YYYY-MM-DD')
  const kind: MoneyKind = customerId === '' ? 'purchase' : 'client'
  return {
    kind,
    customer_id: customerId,
    spent_on: today.startsWith(month) ? today : `${month}-01`,
    rupees: '',
    category: categoryOptions[kind][0].value,
    payment_mode: '',
    description: '',
    party: '',
  }
}

function draftFromEntry(entry: MoneyEntry): Draft {
  return {
    kind: entry.kind,
    customer_id: entry.customer_id ?? '',
    spent_on: entry.spent_on,
    rupees: paiseToInput(entry.amount_paise),
    category: entry.category,
    payment_mode: entry.payment_mode,
    description: entry.description,
    party: entry.party ?? '',
  }
}

export function MoneySection({
  canWrite,
  customerId = '',
  spendLimit,
}: {
  canWrite: boolean
  customerId?: string
  spendLimit?: number
}) {
  const locked = customerId !== ''
  const currentMonth = dayjs().format('YYYY-MM')
  const [month, setMonth] = useState(currentMonth)
  const [adding, setAdding] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [draft, setDraft] = useState<Draft>(() => emptyDraft(currentMonth, customerId))
  const [formError, setFormError] = useState<string | null>(null)
  const report = useMoney(month, customerId)
  const customers = useCustomers({ limit: 100, offset: 0, sort: 'company_name', order: 'asc' })
  const createMoney = useCreateMoney()
  const updateMoney = useUpdateMoney()
  const deleteMoney = useDeleteMoney()
  const pending = createMoney.isPending || updateMoney.isPending
  const kinds = locked ? customerKinds : openKinds

  function shiftMonth(amount: number) {
    setMonth(dayjs(`${month}-01`).add(amount, 'month').format('YYYY-MM'))
  }

  function openNew() {
    setEditingId(null)
    setDraft(emptyDraft(month, customerId))
    setFormError(null)
    setAdding(true)
  }

  function openEdit(entry: MoneyEntry) {
    setEditingId(entry.id)
    setDraft(draftFromEntry(entry))
    setFormError(null)
    setAdding(true)
  }

  function setKind(kind: MoneyKind) {
    setDraft((current) => ({
      ...current,
      kind,
      customer_id: kind === 'purchase' ? '' : current.customer_id || customerId,
      category: categoryOptions[kind].some((item) => item.value === current.category)
        ? current.category
        : categoryOptions[kind][0].value,
    }))
    setFormError(null)
  }

  function save() {
    const description = draft.description.trim()
    if (description === '') {
      setFormError('Enter a description')
      return
    }
    const amount = rupeesToPaise(draft.rupees)
    if (amount === null) {
      setFormError('Enter an amount in rupees')
      return
    }
    const chosenCustomer = locked ? customerId : draft.customer_id
    if (draft.kind !== 'purchase' && chosenCustomer === '') {
      setFormError('Choose a customer')
      return
    }
    const mode = paymentModes.find((item) => item.value === draft.payment_mode)
    if (!mode) {
      setFormError('Choose a mode of payment')
      return
    }
    const input: MoneyEntryInput = {
      kind: draft.kind,
      spent_on: draft.spent_on,
      amount_paise: amount,
      customer_id: draft.kind === 'purchase' ? null : chosenCustomer,
      category: draft.category,
      payment_mode: mode.value,
      description,
      party: draft.party.trim() === '' ? null : draft.party.trim(),
    }
    const done = (spentOn: string) => {
      setMonth(spentOn.slice(0, 7))
      setAdding(false)
      setEditingId(null)
      setDraft(emptyDraft(spentOn.slice(0, 7), customerId))
      setFormError(null)
    }
    if (editingId) {
      updateMoney.mutate({ entryId: editingId, input }, { onSuccess: (entry) => done(entry.spent_on) })
      return
    }
    createMoney.mutate(input, { onSuccess: (entry) => done(entry.spent_on) })
  }

  const customerChoices = customers.data?.items ?? []
  const knownCustomer = customerChoices.some((item) => item.id === draft.customer_id)
  const editingEntry = report.data?.items.find((item) => item.id === editingId)

  return (
    <section className="flex flex-col gap-3">
      {locked ? null : report.isSuccess ? <OverallStrip report={report.data.overall} /> : null}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Typography variant="h6">{locked ? 'Payments this month' : 'This month'}</Typography>
          <Typography color="text.secondary">{dayjs(`${month}-01`).format('MMMM YYYY')}</Typography>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Button variant="outlined" className="w-full sm:w-auto" onClick={() => shiftMonth(-1)}>
            Previous
          </Button>
          <Button
            variant="outlined"
            className="w-full sm:w-auto"
            disabled={month >= currentMonth}
            onClick={() => shiftMonth(1)}
          >
            Next
          </Button>
          {canWrite ? (
            <Button variant="contained" className="w-full sm:w-auto" onClick={adding ? () => setAdding(false) : openNew}>
              {adding ? 'Close' : 'Add entry'}
            </Button>
          ) : null}
        </div>
      </div>
      {report.isPending ? (
        <div className="flex justify-center p-8">
          <CircularProgress />
        </div>
      ) : null}
      {report.isError ? <Alert severity="error">{report.error.message}</Alert> : null}
      {report.isSuccess ? (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
            {locked ? (
              <>
                <SummaryCard label="Income" value={formatRupees(report.data.month_totals.income)} />
                <LimitCard
                  spentPaise={report.data.client_expenses}
                  limitRupees={spendLimit ?? report.data.spend_limit ?? 0}
                />
                <SummaryCard label="Balance" value={formatRupees(report.data.month_totals.balance)} />
              </>
            ) : (
              <>
                <SummaryCard label="Income" value={formatRupees(report.data.month_totals.income)} />
                <SummaryCard label="Expense" value={formatRupees(report.data.month_totals.expense)} />
                <SummaryCard label="Balance" value={formatRupees(report.data.month_totals.balance)} />
                <SummaryCard label="Purchases" value={formatRupees(report.data.purchases)} />
                <SummaryCard label="Client expenses" value={formatRupees(report.data.client_expenses)} />
              </>
            )}
          </div>
          {locked || report.data.by_customer.length === 0 ? null : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {report.data.by_customer.map((row) => (
                <Card key={row.customer_id} className="border border-slate-200">
                  <div className="flex flex-col gap-1 p-3 sm:p-4">
                    <Typography className="font-medium">{row.company_name}</Typography>
                    <Typography variant="body2" color="text.secondary">
                      Income {formatRupees(row.income)}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      Expense {formatRupees(row.expense)}
                    </Typography>
                  </div>
                </Card>
              ))}
            </div>
          )}
          {adding ? (
            <div className="flex flex-col gap-3 rounded-lg border border-slate-200 bg-white p-4">
              {formError ? <Alert severity="error">{formError}</Alert> : null}
              {createMoney.isError ? <Alert severity="error">{createMoney.error.message}</Alert> : null}
              {updateMoney.isError ? <Alert severity="error">{updateMoney.error.message}</Alert> : null}
              <div className="flex flex-col gap-2 sm:flex-row">
                {kinds.map((kind) => (
                  <Button
                    key={kind}
                    variant={draft.kind === kind ? 'contained' : 'outlined'}
                    className="w-full sm:w-auto"
                    onClick={() => setKind(kind)}
                  >
                    {kindLabel(kind)}
                  </Button>
                ))}
              </div>
              {draft.kind === 'purchase' ? null : (
                <TextField
                  select
                  label="Customer"
                  required
                  fullWidth
                  size="small"
                  value={draft.customer_id}
                  disabled={locked}
                  onChange={(event) => setDraft((current) => ({ ...current, customer_id: event.target.value }))}
                >
                  {draft.customer_id !== '' && !knownCustomer ? (
                    <MenuItem value={draft.customer_id}>{editingEntry?.customer_name ?? 'Customer'}</MenuItem>
                  ) : null}
                  {customerChoices.map((customer) => (
                    <MenuItem key={customer.id} value={customer.id}>
                      {customer.company_name}
                    </MenuItem>
                  ))}
                </TextField>
              )}
              <DatePicker
                label="Date"
                value={dayjs(draft.spent_on)}
                onChange={(value) => {
                  if (value?.isValid()) setDraft((current) => ({ ...current, spent_on: value.format('YYYY-MM-DD') }))
                }}
                slotProps={{ textField: { fullWidth: true, size: 'small' } }}
              />
              <TextField
                label="Amount (₹)"
                value={draft.rupees}
                required
                fullWidth
                onChange={(event) => setDraft((current) => ({ ...current, rupees: event.target.value }))}
              />
              <TextField
                select
                label="Mode of payment"
                required
                fullWidth
                size="small"
                value={draft.payment_mode}
                onChange={(event) => setDraft((current) => ({ ...current, payment_mode: event.target.value }))}
                slotProps={{ select: { displayEmpty: true } }}
              >
                {draft.payment_mode === '' ? (
                  <MenuItem value="" disabled>
                    Choose
                  </MenuItem>
                ) : null}
                {paymentModes.map((item) => (
                  <MenuItem key={item.value} value={item.value}>
                    {item.label}
                  </MenuItem>
                ))}
              </TextField>
              <TextField
                select
                label="Category"
                required
                fullWidth
                size="small"
                value={draft.category}
                onChange={(event) => setDraft((current) => ({ ...current, category: event.target.value }))}
              >
                {categoryOptions[draft.kind].map((item) => (
                  <MenuItem key={item.value} value={item.value}>
                    {item.label}
                  </MenuItem>
                ))}
              </TextField>
              <TextField
                label="Description"
                value={draft.description}
                required
                multiline
                minRows={2}
                fullWidth
                onChange={(event) => setDraft((current) => ({ ...current, description: event.target.value }))}
                slotProps={{ htmlInput: { maxLength: 500 } }}
              />
              <TextField
                label={draft.kind === 'income' ? 'Received from' : 'Paid to'}
                value={draft.party}
                fullWidth
                onChange={(event) => setDraft((current) => ({ ...current, party: event.target.value }))}
              />
              <Button variant="contained" className="w-full sm:w-auto" loading={pending} onClick={save}>
                {editingId ? 'Save changes' : 'Save entry'}
              </Button>
            </div>
          ) : null}
          {deleteMoney.isError ? <Alert severity="error">{deleteMoney.error.message}</Alert> : null}
          {report.data.items.length === 0 ? (
            <Typography color="text.secondary">Nothing recorded this month</Typography>
          ) : (
            <ul className="m-0 flex list-none flex-col gap-3 p-0">
              {report.data.items.map((entry) => (
                <li key={entry.id} className="rounded-lg border border-slate-200 bg-white p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <Typography className="break-words">{entry.description}</Typography>
                      <Typography color="text.secondary">
                        {kindLabel(entry.kind)} · {entry.customer_name ?? 'mdusofttech'} ·{' '}
                        {paymentModeLabel(entry.payment_mode)} · {dayjs(entry.spent_on).format('D MMM')}
                      </Typography>
                    </div>
                    <div className="flex shrink-0 flex-col items-end">
                      <Typography
                        className={`font-medium whitespace-nowrap ${entry.kind === 'income' ? 'text-emerald-700' : ''}`}
                      >
                        {entry.kind === 'income' ? '+' : ''}
                        {formatRupees(entry.amount_paise)}
                      </Typography>
                      {canWrite ? (
                        <div className="flex">
                          <IconButton aria-label="Edit entry" onClick={() => openEdit(entry)}>
                            <EditOutlinedIcon />
                          </IconButton>
                          <IconButton
                            aria-label="Remove entry"
                            disabled={deleteMoney.isPending}
                            onClick={() => deleteMoney.mutate(entry.id)}
                          >
                            <DeleteOutlinedIcon />
                          </IconButton>
                        </div>
                      ) : null}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </>
      ) : null}
    </section>
  )
}

function OverallStrip({ report }: { report: { income: number; expense: number; balance: number } }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-4">
      <Typography variant="body2" color="text.secondary">
        Overall
      </Typography>
      <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-3">
        <Typography>Income {formatRupees(report.income)}</Typography>
        <Typography>Expense {formatRupees(report.expense)}</Typography>
        <Typography>Balance {formatRupees(report.balance)}</Typography>
      </div>
    </div>
  )
}

function SummaryCard({ label, value }: { label: string; value: string }) {
  return (
    <Card className="border border-slate-200">
      <div className="flex flex-col gap-1 p-3 sm:p-4">
        <Typography variant="body2" color="text.secondary">
          {label}
        </Typography>
        <Typography variant="h6">{value}</Typography>
      </div>
    </Card>
  )
}

function LimitCard({ spentPaise, limitRupees }: { spentPaise: number; limitRupees: number }) {
  const limitPaise = limitRupees * 100
  const gap = spentPaise - limitPaise
  const tone =
    gap === 0
      ? { text: 'On target', border: 'border-emerald-500', ink: 'text-emerald-700' }
      : gap < 0
        ? {
            text: `${formatRupees(-gap)} short`,
            border: 'border-amber-500',
            ink: 'text-amber-700',
          }
        : { text: `${formatRupees(gap)} over`, border: 'border-red-500', ink: 'text-red-700' }
  return (
    <Card className={`border-2 ${tone.border}`}>
      <div className="flex flex-col gap-1 p-3 sm:p-4">
        <Typography variant="body2" color="text.secondary">
          Client expense
        </Typography>
        <Typography variant="h6">
          {formatRupees(spentPaise)}
          <span className="text-base font-normal text-slate-500"> / {formatRupees(limitPaise)}</span>
        </Typography>
        <p className={`m-0 text-sm font-medium ${tone.ink}`}>{tone.text}</p>
      </div>
    </Card>
  )
}

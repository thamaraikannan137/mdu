import { useState } from 'react'
import { Link as RouterLink } from 'react-router-dom'
import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import CircularProgress from '@mui/material/CircularProgress'
import IconButton from '@mui/material/IconButton'
import MenuItem from '@mui/material/MenuItem'
import Table from '@mui/material/Table'
import TableBody from '@mui/material/TableBody'
import TableCell from '@mui/material/TableCell'
import TableHead from '@mui/material/TableHead'
import TableRow from '@mui/material/TableRow'
import TextField from '@mui/material/TextField'
import ToggleButton from '@mui/material/ToggleButton'
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup'
import Typography from '@mui/material/Typography'
import AddIcon from '@mui/icons-material/Add'
import DeleteOutlinedIcon from '@mui/icons-material/DeleteOutlined'
import EditOutlinedIcon from '@mui/icons-material/EditOutlined'
import { DatePicker } from '@mui/x-date-pickers/DatePicker'
import { MonthPicker } from '@/components/ui/MonthPicker/MonthPicker'
import { useCustomers } from '@/features/customers/useCustomers'
import {
  categoryOptions,
  formatRupees,
  kindLabel,
  paiseToInput,
  paymentModeLabel,
  paymentModes,
  rupeesToPaise,
  type MoneyCustomerTotal,
  type MoneyEntry,
  type MoneyEntryInput,
  type MoneyKind,
  type MoneyReport,
} from '@/features/money/moneyApi'
import { useCreateMoney, useDeleteMoney, useMoney, useUpdateMoney } from '@/features/money/useMoney'
import { useIsMobile } from '@/hooks/useIsMobile'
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

type EntryFilter = 'all' | 'income' | 'expense'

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

function splitRupees(paise: number): { whole: string; fraction: string } {
  const formatted = formatRupees(paise)
  const match = formatted.match(/^(.*)(\.\d{2})$/)
  if (!match) return { whole: formatted, fraction: '' }
  return { whole: match[1], fraction: match[2] }
}

function RupeeAmount({
  paise,
  className,
  size = 'lg',
}: {
  paise: number
  className?: string
  size?: 'lg' | 'md'
}) {
  const parts = splitRupees(paise)
  return (
    <span className={`tabular-nums tracking-tight ${size === 'lg' ? 'text-[30px] font-semibold' : 'text-sm font-semibold'} ${className ?? ''}`}>
      {parts.whole}
      {parts.fraction ? <span className={size === 'lg' ? 'text-lg text-slate-500' : 'text-slate-500'}>{parts.fraction}</span> : null}
    </span>
  )
}

function incomeNote(items: MoneyEntry[]): string {
  const payments = items.filter((item) => item.kind === 'income')
  const customers = new Set(payments.map((item) => item.customer_id).filter((id): id is string => Boolean(id)))
  const paymentWord = payments.length === 1 ? 'payment' : 'payments'
  const customerWord = customers.size === 1 ? 'customer' : 'customers'
  return `${payments.length} ${paymentWord} from ${customers.size} ${customerWord}`
}

export function MoneySection({
  canWrite,
  customerId = '',
  spendLimit,
  showTitle = true,
  pageHeader = false,
}: {
  canWrite: boolean
  customerId?: string
  spendLimit?: number
  showTitle?: boolean
  pageHeader?: boolean
}) {
  const locked = customerId !== ''
  const currentMonth = dayjs().format('YYYY-MM')
  const [month, setMonth] = useState(currentMonth)
  const [adding, setAdding] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [draft, setDraft] = useState<Draft>(() => emptyDraft(currentMonth, customerId))
  const [formError, setFormError] = useState<string | null>(null)
  const [filter, setFilter] = useState<EntryFilter>('all')
  const report = useMoney(month, customerId)
  const customers = useCustomers({ limit: 100, offset: 0, sort: 'company_name', order: 'asc' })
  const createMoney = useCreateMoney()
  const updateMoney = useUpdateMoney()
  const deleteMoney = useDeleteMoney()
  const pending = createMoney.isPending || updateMoney.isPending
  const kinds = locked ? customerKinds : openKinds
  const isMobile = useIsMobile()
  const monthLabel = dayjs(`${month}-01`).format('MMMM')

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
  const visibleItems =
    report.data?.items.filter((entry) => {
      if (filter === 'income') return entry.kind === 'income'
      if (filter === 'expense') return entry.kind !== 'income'
      return true
    }) ?? []

  return (
    <section className="flex flex-col gap-5">
      {pageHeader ? (
        <div className="flex flex-col gap-3 lg:flex-row lg:items-end">
          <div className="min-w-0 flex-1">
            <Typography variant="h5" className="font-semibold tracking-tight text-slate-900">
              Money
            </Typography>
            {report.isSuccess ? (
              <Typography variant="body2" className="mt-1 text-slate-500">
                All time:{' '}
                <span className="tabular-nums text-slate-900">{formatRupees(report.data.overall.income)}</span> in ·{' '}
                <span className="tabular-nums text-slate-900">{formatRupees(report.data.overall.expense)}</span> out ·{' '}
                <span className="font-semibold tabular-nums text-slate-900">{formatRupees(report.data.overall.balance)}</span>{' '}
                balance
              </Typography>
            ) : (
              <Typography variant="body2" className="mt-1 text-slate-500">
                All time totals
              </Typography>
            )}
          </div>
          <div className="flex w-full flex-col gap-2 sm:flex-row sm:items-center lg:w-auto">
            <MonthPicker month={month} onChange={setMonth} />
            {canWrite ? (
              <Button
                variant="contained"
                startIcon={adding ? undefined : <AddIcon />}
                className="w-full sm:w-auto"
                onClick={adding ? () => setAdding(false) : openNew}
              >
                {adding ? 'Close' : 'Add entry'}
              </Button>
            ) : null}
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          {showTitle ? (
            <Typography variant="body1">{locked ? 'Payments this month' : 'This month'}</Typography>
          ) : null}
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <MonthPicker month={month} onChange={setMonth} />
            {canWrite ? (
              <Button variant="contained" className="w-full sm:w-auto" onClick={adding ? () => setAdding(false) : openNew}>
                {adding ? 'Close' : 'Add entry'}
              </Button>
            ) : null}
          </div>
        </div>
      )}
      {report.isPending ? (
        <div className="flex justify-center p-8">
          <CircularProgress />
        </div>
      ) : null}
      {report.isError ? <Alert severity="error">{report.error.message}</Alert> : null}
      {report.isSuccess ? (
        <>
          {locked ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <SummaryCard label="Income" value={formatRupees(report.data.month_totals.income)} />
              <LimitCard
                spentPaise={report.data.client_expenses}
                limitRupees={spendLimit ?? report.data.spend_limit ?? 0}
              />
              <SummaryCard label="Balance" value={formatRupees(report.data.month_totals.balance)} />
            </div>
          ) : (
            <MonthTotals report={report.data} items={report.data.items} />
          )}
          {locked || report.data.by_customer.length === 0 ? null : (
            <CustomerTotals rows={report.data.by_customer} monthIncome={report.data.month_totals.income} monthLabel={monthLabel} isMobile={isMobile} />
          )}
          {adding ? (
            <div className="flex flex-col gap-3 rounded-[10px] border border-slate-200 bg-white p-4">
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
          <EntriesPanel
            items={visibleItems}
            emptyMonth={report.data.items.length === 0}
            filter={filter}
            onFilter={setFilter}
            canWrite={canWrite}
            isMobile={isMobile}
            deleting={deleteMoney.isPending}
            onEdit={openEdit}
            onDelete={(id) => deleteMoney.mutate(id)}
          />
        </>
      ) : null}
    </section>
  )
}

function MonthTotals({ report, items }: { report: MoneyReport; items: MoneyEntry[] }) {
  const monthLabel = dayjs(`${report.month}-01`).format('MMMM')
  return (
    <section aria-label={`${monthLabel} totals`} className="flex flex-col overflow-hidden rounded-[10px] border border-slate-200 bg-white sm:flex-row">
      <div className="flex flex-1 flex-col gap-1.5 px-5 py-5 sm:px-6">
        <Typography variant="body2" className="text-slate-500">
          Income
        </Typography>
        <RupeeAmount paise={report.month_totals.income} />
        <Typography variant="body2" className="text-xs text-slate-500">
          {incomeNote(items)}
        </Typography>
      </div>
      <div className="flex flex-1 flex-col gap-1.5 border-t border-slate-100 px-5 py-5 sm:border-t-0 sm:border-l sm:px-6">
        <Typography variant="body2" className="text-slate-500">
          Expense
        </Typography>
        <RupeeAmount paise={report.month_totals.expense} />
        <Typography variant="body2" className="text-xs tabular-nums text-slate-500">
          Purchases {formatRupees(report.purchases)} · Client expenses {formatRupees(report.client_expenses)}
        </Typography>
      </div>
      <div className="flex flex-1 flex-col gap-1.5 border-t border-slate-100 bg-[#fafafb] px-5 py-5 sm:border-t-0 sm:border-l sm:px-6">
        <Typography variant="body2" className="text-slate-500">
          Balance
        </Typography>
        <RupeeAmount paise={report.month_totals.balance} className={report.month_totals.balance >= 0 ? 'text-emerald-700' : 'text-red-700'} />
        <Typography variant="body2" className="text-xs text-slate-500">
          Income minus expense
        </Typography>
      </div>
    </section>
  )
}

function sharePercent(income: number, monthIncome: number): number {
  if (monthIncome <= 0) return 0
  return Math.round((income / monthIncome) * 100)
}

function ShareBar({ percent }: { percent: number }) {
  return (
    <div className="flex items-center gap-2.5">
      <div aria-hidden="true" className="h-2 min-w-0 flex-1 rounded-sm bg-slate-100">
        <div className="h-2 rounded-sm bg-slate-900" style={{ width: `${Math.min(percent, 100)}%` }} />
      </div>
      <span className="w-9 shrink-0 text-[13px] tabular-nums text-slate-600">{percent}%</span>
    </div>
  )
}

function CustomerTotals({
  rows,
  monthIncome,
  monthLabel,
  isMobile,
}: {
  rows: MoneyCustomerTotal[]
  monthIncome: number
  monthLabel: string
  isMobile: boolean
}) {
  return (
    <section className="overflow-hidden rounded-[10px] border border-slate-200 bg-white">
      <div className="flex items-baseline justify-between px-4 py-4 sm:px-6">
        <Typography className="text-[15px] font-semibold text-slate-900">By customer</Typography>
        <Typography variant="body2" className="text-slate-500">
          {monthLabel}
        </Typography>
      </div>
      {isMobile ? (
        <ul className="m-0 flex list-none flex-col gap-3 border-t border-slate-100 p-4">
          {rows.map((row) => {
            const percent = sharePercent(row.income, monthIncome)
            return (
              <li key={row.customer_id} className="rounded-lg border border-slate-100 p-3">
                <RouterLink to={`/customers/${row.customer_id}`} className="font-medium text-slate-900 no-underline hover:underline">
                  {row.company_name}
                </RouterLink>
                <div className="mt-2">
                  <ShareBar percent={percent} />
                </div>
                <div className="mt-2 grid grid-cols-3 gap-2 text-sm">
                  <div>
                    <Typography variant="body2" className="text-slate-500">
                      Income
                    </Typography>
                    <Typography className="tabular-nums">{formatRupees(row.income)}</Typography>
                  </div>
                  <div>
                    <Typography variant="body2" className="text-slate-500">
                      Expense
                    </Typography>
                    <Typography className="tabular-nums text-slate-500">{formatRupees(row.expense)}</Typography>
                  </div>
                  <div>
                    <Typography variant="body2" className="text-slate-500">
                      Net
                    </Typography>
                    <Typography className="font-semibold tabular-nums">{formatRupees(row.income - row.expense)}</Typography>
                  </div>
                </div>
              </li>
            )
          })}
        </ul>
      ) : (
        <Table>
          <TableHead>
            <TableRow>
              <TableCell className="bg-[#fafafb] text-xs font-medium text-slate-500">Customer</TableCell>
              <TableCell className="bg-[#fafafb] text-xs font-medium text-slate-500">Share of income</TableCell>
              <TableCell align="right" className="bg-[#fafafb] text-xs font-medium text-slate-500">
                Income
              </TableCell>
              <TableCell align="right" className="bg-[#fafafb] text-xs font-medium text-slate-500">
                Expense
              </TableCell>
              <TableCell align="right" className="bg-[#fafafb] text-xs font-medium text-slate-500">
                Net
              </TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {rows.map((row) => (
              <TableRow key={row.customer_id}>
                <TableCell>
                  <RouterLink to={`/customers/${row.customer_id}`} className="font-medium text-slate-900 no-underline hover:underline">
                    {row.company_name}
                  </RouterLink>
                </TableCell>
                <TableCell>
                  <ShareBar percent={sharePercent(row.income, monthIncome)} />
                </TableCell>
                <TableCell align="right" className="tabular-nums">
                  {formatRupees(row.income)}
                </TableCell>
                <TableCell align="right" className="tabular-nums text-slate-500">
                  {formatRupees(row.expense)}
                </TableCell>
                <TableCell align="right" className="font-semibold tabular-nums">
                  {formatRupees(row.income - row.expense)}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </section>
  )
}

function EntriesPanel({
  items,
  emptyMonth,
  filter,
  onFilter,
  canWrite,
  isMobile,
  deleting,
  onEdit,
  onDelete,
}: {
  items: MoneyEntry[]
  emptyMonth: boolean
  filter: EntryFilter
  onFilter: (filter: EntryFilter) => void
  canWrite: boolean
  isMobile: boolean
  deleting: boolean
  onEdit: (entry: MoneyEntry) => void
  onDelete: (id: string) => void
}) {
  return (
    <section className="overflow-hidden rounded-[10px] border border-slate-200 bg-white">
      <div className="flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:px-6">
        <Typography className="text-[15px] font-semibold text-slate-900">Entries</Typography>
        <ToggleButtonGroup
          exclusive
          size="small"
          value={filter}
          aria-label="Filter entries"
          onChange={(_, value: EntryFilter | null) => {
            if (value) onFilter(value)
          }}
          className="w-full sm:ml-auto sm:w-auto"
        >
          <ToggleButton value="all" className="flex-1">
            All
          </ToggleButton>
          <ToggleButton value="income" className="flex-1">
            Income
          </ToggleButton>
          <ToggleButton value="expense" className="flex-1">
            Expense
          </ToggleButton>
        </ToggleButtonGroup>
      </div>
      {emptyMonth ? (
        <Typography variant="body2" color="text.secondary" className="border-t border-slate-100 px-4 py-6 sm:px-6">
          Nothing recorded this month
        </Typography>
      ) : items.length === 0 ? (
        <Typography variant="body2" color="text.secondary" className="border-t border-slate-100 px-4 py-6 sm:px-6">
          No matching entries
        </Typography>
      ) : isMobile ? (
        <ul className="m-0 flex list-none flex-col gap-3 border-t border-slate-100 p-4">
          {items.map((entry) => (
            <li key={entry.id} className="rounded-lg border border-slate-100 p-3">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <Typography className="break-words font-medium">{entry.description}</Typography>
                  <Typography variant="body2" className="text-slate-500">
                    {kindLabel(entry.kind)}
                  </Typography>
                  <Typography variant="body2" className="mt-1 text-slate-600">
                    {dayjs(entry.spent_on).format('D MMM')} · {entry.customer_name ?? 'mdusofttech'} ·{' '}
                    {paymentModeLabel(entry.payment_mode)}
                  </Typography>
                </div>
                <Typography className={`shrink-0 font-semibold tabular-nums ${entry.kind === 'income' ? 'text-emerald-700' : 'text-slate-900'}`}>
                  {entry.kind === 'income' ? '+' : ''}
                  {formatRupees(entry.amount_paise)}
                </Typography>
              </div>
              {canWrite ? (
                <div className="mt-1 flex justify-end">
                  <IconButton aria-label="Edit entry" onClick={() => onEdit(entry)}>
                    <EditOutlinedIcon />
                  </IconButton>
                  <IconButton aria-label="Delete entry" disabled={deleting} onClick={() => onDelete(entry.id)}>
                    <DeleteOutlinedIcon />
                  </IconButton>
                </div>
              ) : null}
            </li>
          ))}
        </ul>
      ) : (
        <Table>
          <TableHead>
            <TableRow>
              <TableCell className="bg-[#fafafb] text-xs font-medium text-slate-500">Date</TableCell>
              <TableCell className="bg-[#fafafb] text-xs font-medium text-slate-500">Description</TableCell>
              <TableCell className="bg-[#fafafb] text-xs font-medium text-slate-500">Customer</TableCell>
              <TableCell className="bg-[#fafafb] text-xs font-medium text-slate-500">Method</TableCell>
              <TableCell align="right" className="bg-[#fafafb] text-xs font-medium text-slate-500">
                Amount
              </TableCell>
              <TableCell align="right" className="bg-[#fafafb] text-xs font-medium text-slate-500">
                <span className="sr-only">Actions</span>
              </TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {items.map((entry) => (
              <TableRow key={entry.id}>
                <TableCell className="tabular-nums text-slate-600">{dayjs(entry.spent_on).format('D MMM')}</TableCell>
                <TableCell>
                  <Typography className="font-medium">{entry.description}</Typography>
                  <Typography variant="body2" className="text-slate-500">
                    {kindLabel(entry.kind)}
                  </Typography>
                </TableCell>
                <TableCell className="text-slate-700">{entry.customer_name ?? 'mdusofttech'}</TableCell>
                <TableCell className="text-slate-700">{paymentModeLabel(entry.payment_mode)}</TableCell>
                <TableCell align="right" className={`font-semibold tabular-nums ${entry.kind === 'income' ? 'text-emerald-700' : ''}`}>
                  {entry.kind === 'income' ? '+' : ''}
                  {formatRupees(entry.amount_paise)}
                </TableCell>
                <TableCell align="right">
                  {canWrite ? (
                    <div className="flex justify-end">
                      <IconButton aria-label="Edit entry" onClick={() => onEdit(entry)}>
                        <EditOutlinedIcon />
                      </IconButton>
                      <IconButton aria-label="Delete entry" disabled={deleting} onClick={() => onDelete(entry.id)}>
                        <DeleteOutlinedIcon />
                      </IconButton>
                    </div>
                  ) : null}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </section>
  )
}

function SummaryCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-[10px] border border-slate-200 bg-white p-4">
      <Typography variant="body2" className="text-slate-500">
        {label}
      </Typography>
      <Typography className="mt-1 text-lg font-semibold tabular-nums">{value}</Typography>
    </div>
  )
}

function LimitCard({ spentPaise, limitRupees }: { spentPaise: number; limitRupees: number }) {
  const limitPaise = limitRupees * 100
  const gap = spentPaise - limitPaise
  const tone =
    gap === 0
      ? { text: 'On target', ink: 'text-emerald-700' }
      : gap < 0
        ? { text: `${formatRupees(-gap)} short`, ink: 'text-amber-700' }
        : { text: `${formatRupees(gap)} over`, ink: 'text-red-700' }
  return (
    <div className="rounded-[10px] border border-slate-200 bg-white p-4">
      <Typography variant="body2" className="text-slate-500">
        Client expense
      </Typography>
      <Typography className="mt-1 text-lg font-semibold tabular-nums">
        {formatRupees(spentPaise)}
        <span className="text-slate-500"> / {formatRupees(limitPaise)}</span>
      </Typography>
      <Typography variant="body2" className={tone.ink}>
        {tone.text}
      </Typography>
    </div>
  )
}

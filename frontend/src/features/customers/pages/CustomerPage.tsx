import { useState, type ReactNode } from 'react'
import { Link as RouterLink, useNavigate, useParams } from 'react-router-dom'
import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import Tab from '@mui/material/Tab'
import Tabs from '@mui/material/Tabs'
import IconButton from '@mui/material/IconButton'
import CircularProgress from '@mui/material/CircularProgress'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogContentText from '@mui/material/DialogContentText'
import DialogTitle from '@mui/material/DialogTitle'
import Link from '@mui/material/Link'
import Menu from '@mui/material/Menu'
import MenuItem from '@mui/material/MenuItem'
import Typography from '@mui/material/Typography'
import EmailOutlinedIcon from '@mui/icons-material/EmailOutlined'
import MoreHorizIcon from '@mui/icons-material/MoreHoriz'
import PhoneOutlinedIcon from '@mui/icons-material/PhoneOutlined'
import PlaceOutlinedIcon from '@mui/icons-material/PlaceOutlined'
import EditOutlinedIcon from '@mui/icons-material/EditOutlined'
import { useCan } from '@/features/auth/useSession'
import { CustomerCredentials } from '@/features/customers/components/CustomerCredentials'
import { CustomerForm } from '@/features/customers/components/CustomerForm'
import { CustomerMonthlyNotes } from '@/features/customers/components/CustomerMonthlyNotes'
import { CustomerPaymentRequests } from '@/features/customers/components/CustomerPaymentRequests'
import { CustomerPosts } from '@/features/customers/components/CustomerPosts'
import { MoneySection } from '@/features/money/components/MoneySection'
import { toCustomerInput, type Customer, type CustomerInput } from '@/features/customers/customerApi'
import { useCustomer, useDeleteCustomer, useUpdateCustomer } from '@/features/customers/useCustomers'

function filled(value: string | null): string | null {
  const text = value?.trim()
  return text ? text : null
}

function addressLines(customer: Customer): string[] {
  const cityLine = [filled(customer.city), filled(customer.state)].filter(Boolean).join(', ')
  const countryLine = [filled(customer.country), filled(customer.pincode)].filter(Boolean).join(' ')
  return [filled(customer.address), cityLine, countryLine].filter((line): line is string => Boolean(line))
}

function CustomerSidebar({
  customer,
  canEdit,
  onSetPassword,
  onDelete,
}: {
  customer: Customer
  canEdit: boolean
  onSetPassword: () => void
  onDelete: () => void
}) {
  const email = filled(customer.email)
  const phone = filled(customer.phone)
  const address = addressLines(customer)

  return (
    <aside className="flex w-full flex-col rounded-xl border border-slate-200 bg-white xl:w-80 xl:shrink-0">
      <div className="flex flex-col gap-3.5 border-b border-slate-100 px-5 py-4">
        <Typography className="text-xs font-semibold tracking-wide text-slate-500 uppercase">Contact</Typography>
        {email ? (
          <ContactRow icon={<EmailOutlinedIcon fontSize="small" />} label="Email">
            <Typography variant="body2" className="break-all">
              <Link href={`mailto:${email}`} underline="hover">
                {email}
              </Link>
            </Typography>
          </ContactRow>
        ) : null}
        {phone ? (
          <ContactRow icon={<PhoneOutlinedIcon fontSize="small" />} label="Phone">
            <Typography variant="body2">
              <Link href={`tel:${phone}`} underline="hover">
                {phone}
              </Link>
            </Typography>
          </ContactRow>
        ) : null}
        {email || phone ? null : (
          <Typography variant="body2" color="text.secondary">
            No email or phone
          </Typography>
        )}
      </div>
      <div className="flex flex-col gap-3 border-b border-slate-100 px-5 py-4">
        <Typography className="text-xs font-semibold tracking-wide text-slate-500 uppercase">Client portal</Typography>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <Typography variant="body2" className="text-slate-700">
            {customer.login_enabled ? 'Sign in enabled' : 'No password set yet'}
          </Typography>
          {canEdit ? (
            <Button variant="outlined" className="w-full sm:w-auto" onClick={onSetPassword}>
              {customer.login_enabled ? 'Change password' : 'Set password'}
            </Button>
          ) : null}
        </div>
      </div>
      <div className="flex flex-col gap-3.5 px-5 py-4">
        <Typography className="text-xs font-semibold tracking-wide text-slate-500 uppercase">Address</Typography>
        {address.length > 0 ? (
          <ContactRow icon={<PlaceOutlinedIcon fontSize="small" />} label="Location">
            {address.map((line) => (
              <Typography key={line} variant="body2" className="break-words text-slate-700">
                {line}
              </Typography>
            ))}
          </ContactRow>
        ) : (
          <Typography variant="body2" color="text.secondary">
            No address
          </Typography>
        )}
      </div>
      {canEdit ? (
        <div className="px-5 pb-5">
          <Button variant="outlined" color="error" className="w-full" onClick={onDelete}>
            Delete customer
          </Button>
        </div>
      ) : null}
    </aside>
  )
}

function ContactRow({ icon, label, children }: { icon: ReactNode; label: string; children: ReactNode }) {
  return (
    <div className="flex items-start gap-3">
      <span className="mt-0.5 text-slate-400">{icon}</span>
      <div className="min-w-0">
        <Typography variant="body2" color="text.secondary">
          {label}
        </Typography>
        {children}
      </div>
    </div>
  )
}

export function CustomerPage() {
  const { customerId = '' } = useParams()
  const navigate = useNavigate()
  const customerQuery = useCustomer(customerId)
  const updateCustomer = useUpdateCustomer(customerId)
  const deleteCustomer = useDeleteCustomer()
  const canEdit = useCan('customers.write')
  const canReadMoney = useCan('money.read')
  const canWriteMoney = useCan('money.write')
  const [editing, setEditing] = useState(false)
  const [section, setSection] = useState<'posts' | 'notes' | 'payments' | 'credentials'>('posts')
  const [confirmingDelete, setConfirmingDelete] = useState(false)
  const [menuAnchor, setMenuAnchor] = useState<HTMLElement | null>(null)
  const [loadedId, setLoadedId] = useState('')
  const [values, setValues] = useState<CustomerInput | null>(null)
  const customer = customerQuery.data

  if (customer && customer.id !== loadedId) {
    setLoadedId(customer.id)
    setValues(toCustomerInput(customer))
    setEditing(false)
    setSection('posts')
  }

  const person = customer
    ? [filled(customer.first_name), filled(customer.last_name)].filter(Boolean).join(' ')
    : ''
  const initial = customer?.company_name.trim().slice(0, 1).toUpperCase() || 'C'

  function openDelete() {
    deleteCustomer.reset()
    setMenuAnchor(null)
    setConfirmingDelete(true)
  }

  return (
    <div className="flex w-full flex-col gap-4">
      {customerQuery.isPending ? (
        <div className="flex justify-center p-8">
          <CircularProgress />
        </div>
      ) : null}
      {customerQuery.isError ? <Alert severity="error">{customerQuery.error.message}</Alert> : null}
      {customer && values ? (
        <>
          <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-sm text-slate-500">
            <RouterLink to="/customers" className="text-slate-500 no-underline hover:underline">
              Customers
            </RouterLink>
            <span aria-hidden="true">/</span>
            <span className="font-medium text-slate-900">{customer.company_name}</span>
          </nav>
          <section className="flex flex-col gap-4 rounded-[14px] border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:p-6">
            <div className="flex min-w-0 flex-1 items-center gap-4">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-[14px] bg-[#2563eb] text-[22px] font-semibold text-white">
                {initial}
              </div>
              <div className="min-w-0">
                <Typography variant="h5" className="break-words font-bold tracking-tight text-slate-900">
                  {customer.company_name}
                </Typography>
                <Typography variant="body2" className="mt-1 text-slate-600">
                  {person ? `Contact person · ${person}` : 'No contact person'}
                </Typography>
              </div>
            </div>
            {canEdit ? (
              <div className="flex w-full gap-2 sm:w-auto">
                <Button
                  variant="outlined"
                  startIcon={<EditOutlinedIcon />}
                  className="flex-1 sm:flex-none"
                  onClick={() => setEditing(true)}
                >
                  Edit
                </Button>
                <IconButton
                  aria-label="More actions"
                  className="rounded-lg border border-slate-300"
                  onClick={(event) => setMenuAnchor(event.currentTarget)}
                >
                  <MoreHorizIcon />
                </IconButton>
                <Menu anchorEl={menuAnchor} open={Boolean(menuAnchor)} onClose={() => setMenuAnchor(null)}>
                  <MenuItem
                    onClick={() => {
                      setMenuAnchor(null)
                      setEditing(true)
                    }}
                  >
                    Edit customer
                  </MenuItem>
                  <MenuItem onClick={openDelete}>Delete customer</MenuItem>
                </Menu>
              </div>
            ) : null}
          </section>
          {editing ? (
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <CustomerForm
                values={values}
                onChange={setValues}
                pending={updateCustomer.isPending}
                errorMessage={updateCustomer.isError ? updateCustomer.error.message : undefined}
                submitLabel="Save"
                loginEnabled={customer.login_enabled}
                onCancel={() => {
                  setValues(toCustomerInput(customer))
                  setEditing(false)
                  updateCustomer.reset()
                }}
                onSubmit={(input) => {
                  updateCustomer.mutate(input, {
                    onSuccess(updated) {
                      setValues(toCustomerInput(updated))
                      setEditing(false)
                    },
                  })
                }}
              />
            </div>
          ) : null}
          <div className="flex flex-col gap-6 xl:flex-row xl:items-start">
            <div className="flex min-w-0 flex-1 flex-col gap-5">
              <Tabs
                value={section === 'payments' && !canReadMoney ? 'posts' : section}
                onChange={(_event, value: 'posts' | 'notes' | 'payments' | 'credentials') => setSection(value)}
                variant="scrollable"
                scrollButtons={false}
                aria-label="Customer activity"
              >
                <Tab value="posts" label="Posts" id="customer-tab-posts" aria-controls="customer-panel-posts" />
                <Tab value="notes" label="Monthly notes" id="customer-tab-notes" aria-controls="customer-panel-notes" />
                {canReadMoney ? (
                  <Tab
                    value="payments"
                    label="Payments"
                    id="customer-tab-payments"
                    aria-controls="customer-panel-payments"
                  />
                ) : null}
                <Tab
                  value="credentials"
                  label="Credentials"
                  id="customer-tab-credentials"
                  aria-controls="customer-panel-credentials"
                />
              </Tabs>
              <div
                role="tabpanel"
                id="customer-panel-posts"
                aria-labelledby="customer-tab-posts"
                hidden={section !== 'posts'}
              >
                <CustomerPosts
                  customerId={customer.id}
                  canWrite={canEdit}
                  videoLimit={customer.video_limit}
                  posterLimit={customer.poster_limit}
                  showTitle={false}
                />
              </div>
              <div
                role="tabpanel"
                id="customer-panel-notes"
                aria-labelledby="customer-tab-notes"
                hidden={section !== 'notes'}
              >
                <CustomerMonthlyNotes customerId={customer.id} canWrite={canEdit} />
              </div>
              {canReadMoney ? (
                <div
                  role="tabpanel"
                  id="customer-panel-payments"
                  aria-labelledby="customer-tab-payments"
                  hidden={section !== 'payments'}
                >
                  <div className="flex flex-col gap-6">
                    <CustomerPaymentRequests customerId={customer.id} canWrite={canWriteMoney} />
                    <MoneySection
                      customerId={customer.id}
                      spendLimit={customer.spend_limit}
                      canWrite={canWriteMoney}
                      showTitle={false}
                    />
                  </div>
                </div>
              ) : null}
              <div
                role="tabpanel"
                id="customer-panel-credentials"
                aria-labelledby="customer-tab-credentials"
                hidden={section !== 'credentials'}
              >
                <CustomerCredentials customerId={customer.id} canWrite={canEdit} />
              </div>
            </div>
            <CustomerSidebar
              customer={customer}
              canEdit={canEdit}
              onSetPassword={() => setEditing(true)}
              onDelete={openDelete}
            />
          </div>
          <Dialog
            open={confirmingDelete}
            onClose={() => {
              if (!deleteCustomer.isPending) setConfirmingDelete(false)
            }}
            fullWidth
          >
            <DialogTitle>Delete customer</DialogTitle>
            <DialogContent className="flex flex-col gap-3">
              {deleteCustomer.isError ? <Alert severity="error">{deleteCustomer.error.message}</Alert> : null}
              <DialogContentText>
                Delete {customer.company_name}? This removes their client record, the videos and posters posted for
                them, and the payments marked for them.
              </DialogContentText>
            </DialogContent>
            <DialogActions className="flex flex-col gap-2 px-4 pb-4 sm:flex-row">
              <Button
                variant="text"
                className="w-full sm:w-auto"
                disabled={deleteCustomer.isPending}
                onClick={() => setConfirmingDelete(false)}
              >
                Cancel
              </Button>
              <Button
                variant="contained"
                color="error"
                className="w-full sm:w-auto"
                loading={deleteCustomer.isPending}
                onClick={() => {
                  deleteCustomer.mutate(customer.id, {
                    onSuccess() {
                      setConfirmingDelete(false)
                      navigate('/customers')
                    },
                  })
                }}
              >
                Delete
              </Button>
            </DialogActions>
          </Dialog>
        </>
      ) : null}
    </div>
  )
}

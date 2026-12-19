import { useState, type ReactNode } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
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
import Typography from '@mui/material/Typography'
import DeleteOutlinedIcon from '@mui/icons-material/DeleteOutlined'
import EditOutlinedIcon from '@mui/icons-material/EditOutlined'
import EmailOutlinedIcon from '@mui/icons-material/EmailOutlined'
import PhoneOutlinedIcon from '@mui/icons-material/PhoneOutlined'
import PlaceOutlinedIcon from '@mui/icons-material/PlaceOutlined'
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

function CustomerProfile({ customer, actions }: { customer: Customer; actions?: ReactNode }) {
  const person = [filled(customer.first_name), filled(customer.last_name)].filter(Boolean).join(' ')
  const initial = customer.company_name.trim().slice(0, 1).toUpperCase() || 'C'
  const email = filled(customer.email)
  const phone = filled(customer.phone)
  const address = addressLines(customer)

  return (
    <div>
      <div className="flex items-center gap-3 bg-slate-50 px-4 py-4">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#1677ff] text-lg font-semibold text-white">
          {initial}
        </div>
        <div className="min-w-0 flex-1">
          <Typography variant="body1" className="break-words">
            {customer.company_name}
          </Typography>
          {person ? (
            <Typography variant="body2" color="text.secondary" className="break-words">
              {person}
            </Typography>
          ) : null}
        </div>
        {actions ? <div className="flex shrink-0">{actions}</div> : null}
      </div>
      <div className="flex flex-col gap-4 p-4">
        <div className="flex flex-col gap-2">
          <Typography variant="body2" color="text.secondary">
            Contact
          </Typography>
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
        <div className="flex flex-col gap-2 border-t border-slate-100 pt-4">
          <Typography variant="body2" color="text.secondary">
            Sign in
          </Typography>
          <Typography variant="body2">{customer.login_enabled ? 'Enabled' : 'No password yet'}</Typography>
        </div>
        <div className="flex flex-col gap-2 border-t border-slate-100 pt-4">
          <Typography variant="body2" color="text.secondary">
            Address
          </Typography>
          {address.length > 0 ? (
            <ContactRow icon={<PlaceOutlinedIcon fontSize="small" />} label="Location">
              {address.map((line) => (
                <Typography key={line} variant="body2" className="break-words">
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
      </div>
    </div>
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
  const [loadedId, setLoadedId] = useState('')
  const [values, setValues] = useState<CustomerInput | null>(null)
  const customer = customerQuery.data

  if (customer && customer.id !== loadedId) {
    setLoadedId(customer.id)
    setValues(toCustomerInput(customer))
    setEditing(false)
    setSection('posts')
  }

  const profileActions = canEdit ? (
    <>
      <IconButton aria-label="Edit" onClick={() => setEditing(true)}>
        <EditOutlinedIcon />
      </IconButton>
      <IconButton
        aria-label="Delete"
        color="error"
        onClick={() => {
          deleteCustomer.reset()
          setConfirmingDelete(true)
        }}
      >
        <DeleteOutlinedIcon />
      </IconButton>
    </>
  ) : null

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
          <div className="flex flex-col gap-4 lg:flex-row lg:items-start">
            <div className="flex min-w-0 flex-1 flex-col gap-4">
              <div>
                <Typography variant="h6">{customer.company_name}</Typography>
                {`${customer.first_name ?? ''} ${customer.last_name ?? ''}`.trim() ? (
                  <Typography variant="body2" color="text.secondary">
                    {`${customer.first_name ?? ''} ${customer.last_name ?? ''}`.trim()}
                  </Typography>
                ) : null}
              </div>
              {editing ? (
                <div className="rounded-lg border border-slate-200 bg-white p-4">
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
              ) : (
                <div className="overflow-hidden rounded-lg border border-slate-200 bg-white lg:hidden">
                  <CustomerProfile customer={customer} actions={profileActions} />
                </div>
              )}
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
            {editing ? null : (
              <aside className="hidden w-80 shrink-0 lg:sticky lg:top-20 lg:block">
                <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
                  <CustomerProfile customer={customer} actions={profileActions} />
                </div>
              </aside>
            )}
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

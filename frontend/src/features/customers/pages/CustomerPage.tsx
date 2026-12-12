import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import CircularProgress from '@mui/material/CircularProgress'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogContentText from '@mui/material/DialogContentText'
import DialogTitle from '@mui/material/DialogTitle'
import Typography from '@mui/material/Typography'
import { useCan } from '@/features/auth/useSession'
import { CustomerForm } from '@/features/customers/components/CustomerForm'
import { CustomerPosts } from '@/features/customers/components/CustomerPosts'
import { MoneySection } from '@/features/money/components/MoneySection'
import { toCustomerInput, type Customer, type CustomerInput } from '@/features/customers/customerApi'
import { useCustomer, useDeleteCustomer, useUpdateCustomer } from '@/features/customers/useCustomers'

function shown(value: string | null): string {
  return value && value.trim() ? value : '—'
}

function DetailItem({ label, value, className }: { label: string; value: string | null; className?: string }) {
  return (
    <div className={className}>
      <Typography variant="body2" color="text.secondary">
        {label}
      </Typography>
      <Typography>{shown(value)}</Typography>
    </div>
  )
}

function CustomerProfile({ customer }: { customer: Customer }) {
  return (
    <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <DetailItem label="Company" value={customer.company_name} className="sm:col-span-2 lg:col-span-4" />
      <DetailItem label="Videos per month" value={String(customer.video_limit)} />
      <DetailItem label="Posters per month" value={String(customer.poster_limit)} />
      <DetailItem label="Spend per month" value={String(customer.spend_limit)} />
      <DetailItem label="First name" value={customer.first_name} />
      <DetailItem label="Last name" value={customer.last_name} />
      <DetailItem label="Email" value={customer.email} />
      <DetailItem label="Phone" value={customer.phone} />
      <DetailItem label="Address" value={customer.address} className="sm:col-span-2 lg:col-span-4" />
      <DetailItem label="City" value={customer.city} />
      <DetailItem label="State" value={customer.state} />
      <DetailItem label="Country" value={customer.country} />
      <DetailItem label="Pincode" value={customer.pincode} />
    </dl>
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
  const [confirmingDelete, setConfirmingDelete] = useState(false)
  const [loadedId, setLoadedId] = useState('')
  const [values, setValues] = useState<CustomerInput | null>(null)
  const customer = customerQuery.data

  if (customer && customer.id !== loadedId) {
    setLoadedId(customer.id)
    setValues(toCustomerInput(customer))
    setEditing(false)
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
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <Typography variant="h5">{customer.company_name}</Typography>
              {`${customer.first_name ?? ''} ${customer.last_name ?? ''}`.trim() ? (
                <Typography color="text.secondary">
                  {`${customer.first_name ?? ''} ${customer.last_name ?? ''}`.trim()}
                </Typography>
              ) : null}
            </div>
            {editing || !canEdit ? null : (
              <div className="flex flex-col gap-2 sm:flex-row">
                <Button variant="outlined" className="w-full sm:w-auto" onClick={() => setEditing(true)}>
                  Edit
                </Button>
                <Button
                  variant="outlined"
                  color="error"
                  className="w-full sm:w-auto"
                  onClick={() => {
                    deleteCustomer.reset()
                    setConfirmingDelete(true)
                  }}
                >
                  Delete
                </Button>
              </div>
            )}
          </div>
          <div className="rounded-lg border border-slate-200 bg-white p-4">
            {editing ? (
              <CustomerForm
                values={values}
                onChange={setValues}
                pending={updateCustomer.isPending}
                errorMessage={updateCustomer.isError ? updateCustomer.error.message : undefined}
                submitLabel="Save"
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
            ) : (
              <CustomerProfile customer={customer} />
            )}
          </div>
          <CustomerPosts
            customerId={customer.id}
            canWrite={canEdit}
            videoLimit={customer.video_limit}
            posterLimit={customer.poster_limit}
          />
          {canReadMoney ? (
            <MoneySection customerId={customer.id} spendLimit={customer.spend_limit} canWrite={canWriteMoney} />
          ) : null}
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

import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Typography from '@mui/material/Typography'
import { CustomerForm } from '@/features/customers/components/CustomerForm'
import { emptyCustomerInput, type CustomerInput } from '@/features/customers/customerApi'
import { useCreateCustomer } from '@/features/customers/useCustomers'

export function AddCustomerPage() {
  const navigate = useNavigate()
  const createCustomer = useCreateCustomer()
  const [values, setValues] = useState<CustomerInput>(emptyCustomerInput)

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-4">
      <Typography variant="h5">Add customer</Typography>
      <div className="rounded-lg border border-slate-200 bg-white p-4">
        <CustomerForm
          values={values}
          onChange={setValues}
          pending={createCustomer.isPending}
          errorMessage={createCustomer.isError ? createCustomer.error.message : undefined}
          submitLabel="Save"
          onCancel={() => navigate('/customers')}
          onSubmit={(input) => {
            createCustomer.mutate(input, {
              onSuccess(customer) {
                navigate(`/customers/${customer.id}`)
              },
            })
          }}
        />
      </div>
    </div>
  )
}

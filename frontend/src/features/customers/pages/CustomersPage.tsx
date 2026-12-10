import { useNavigate } from 'react-router-dom'
import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import CircularProgress from '@mui/material/CircularProgress'
import Typography from '@mui/material/Typography'
import { DataTable, type DataColumn } from '@/components/ui/DataTable/DataTable'
import { useCan } from '@/features/auth/useSession'
import type { Customer } from '@/features/customers/customerApi'
import { useCustomers } from '@/features/customers/useCustomers'
import { useTableQuery } from '@/hooks/useTableQuery'
import { toListParams } from '@/utils/listQuery'

function shown(value: string | null): string {
  return value && value.trim() ? value : '—'
}

const columns: DataColumn<Customer>[] = [
  { key: 'company_name', title: 'Company', sortable: true, render: (row) => row.company_name },
  { key: 'first_name', title: 'First name', sortable: true, render: (row) => shown(row.first_name) },
  { key: 'last_name', title: 'Last name', sortable: true, render: (row) => shown(row.last_name) },
  { key: 'email', title: 'Email', sortable: true, render: (row) => shown(row.email) },
  { key: 'phone', title: 'Phone', sortable: true, render: (row) => shown(row.phone) },
  { key: 'city', title: 'City', sortable: true, render: (row) => shown(row.city) },
]

export function CustomersPage() {
  const navigate = useNavigate()
  const table = useTableQuery('company_name')
  const params = toListParams(table.query)
  const customersQuery = useCustomers(params)
  const canAdd = useCan('customers.write')

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Typography variant="h5">Customers</Typography>
        {canAdd ? (
          <Button variant="contained" className="w-full sm:w-auto" onClick={() => navigate('/customers/new')}>
            Add customer
          </Button>
        ) : null}
      </div>
      {customersQuery.isPending ? (
        <div className="flex justify-center p-8">
          <CircularProgress />
        </div>
      ) : null}
      {customersQuery.isError ? <Alert severity="error">{customersQuery.error.message}</Alert> : null}
      {customersQuery.isSuccess ? (
        <DataTable
          columns={columns}
          rows={customersQuery.data.items}
          rowKey={(row) => row.id}
          total={customersQuery.data.total}
          page={table.query.page}
          pageSize={table.query.pageSize}
          search={table.search}
          sortField={table.query.sortField}
          sortOrder={table.query.sortOrder}
          searchPlaceholder="Company, name, email, phone, city"
          emptyText={table.query.search ? 'No matching customers' : 'No customers yet'}
          onSearch={table.onSearch}
          onChange={table.onChange}
          onRowClick={(row) => navigate(`/customers/${row.id}`)}
        />
      ) : null}
    </div>
  )
}

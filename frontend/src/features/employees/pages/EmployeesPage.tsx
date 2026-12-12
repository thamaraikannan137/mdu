import { useNavigate } from 'react-router-dom'
import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import CircularProgress from '@mui/material/CircularProgress'
import Typography from '@mui/material/Typography'
import { DataTable, type DataColumn } from '@/components/ui/DataTable/DataTable'
import type { Employee } from '@/features/employees/employeeApi'
import { useCan } from '@/features/auth/useSession'
import { useEmployees } from '@/features/employees/useEmployees'
import { useTableQuery } from '@/hooks/useTableQuery'
import { dayjs } from '@/utils/dayjs'
import { toListParams } from '@/utils/listQuery'

const columns: DataColumn<Employee>[] = [
  { key: 'first_name', title: 'First name', sortable: true, render: (row) => row.first_name },
  { key: 'last_name', title: 'Last name', sortable: true, render: (row) => row.last_name },
  { key: 'email', title: 'Email', sortable: true, render: (row) => row.email },
  { key: 'phone', title: 'Phone', sortable: true, render: (row) => row.phone },
  { key: 'city', title: 'City', sortable: true, render: (row) => row.city },
  { key: 'job_title', title: 'Job title', sortable: true, render: (row) => row.job_title },
  {
    key: 'joined_on',
    title: 'Joined',
    sortable: true,
    render: (row) => (row.joined_on ? dayjs(row.joined_on).format('D MMM YYYY') : '—'),
  },
  { key: 'role', title: 'Role', render: (row) => row.role.name },
]

export function EmployeesPage() {
  const navigate = useNavigate()
  const table = useTableQuery('first_name')
  const params = toListParams(table.query)
  const employeesQuery = useEmployees(params)
  const canAdd = useCan('employees.write')

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Typography variant="h5">Employees</Typography>
        {canAdd ? (
          <Button variant="contained" className="w-full sm:w-auto" onClick={() => navigate('/employees/new')}>
            Add employee
          </Button>
        ) : null}
      </div>
      {employeesQuery.isPending ? (
        <div className="flex justify-center p-8">
          <CircularProgress />
        </div>
      ) : null}
      {employeesQuery.isError ? <Alert severity="error">{employeesQuery.error.message}</Alert> : null}
      {employeesQuery.isSuccess ? (
        <DataTable
          columns={columns}
          rows={employeesQuery.data.items}
          rowKey={(row) => row.id}
          total={employeesQuery.data.total}
          page={table.query.page}
          pageSize={table.query.pageSize}
          search={table.search}
          sortField={table.query.sortField}
          sortOrder={table.query.sortOrder}
          searchPlaceholder="First name, last name, email, phone, city"
          emptyText={table.query.search ? 'No matching employees' : 'No employees yet'}
          onSearch={table.onSearch}
          onChange={table.onChange}
          onRowClick={(row) => navigate(`/employees/${row.id}`)}
        />
      ) : null}
    </div>
  )
}

import { useNavigate } from 'react-router-dom'
import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import CircularProgress from '@mui/material/CircularProgress'
import Typography from '@mui/material/Typography'
import { DataTable, type DataColumn } from '@/components/ui/DataTable/DataTable'
import { useCan } from '@/features/auth/useSession'
import type { Lead } from '@/features/leads/leadApi'
import { useLeads } from '@/features/leads/useLeads'
import { useTableQuery } from '@/hooks/useTableQuery'
import { toListParams } from '@/utils/listQuery'

function shown(value: string | null): string {
  return value && value.trim() ? value : '—'
}

function contactName(lead: Lead): string {
  const name = `${lead.first_name ?? ''} ${lead.last_name ?? ''}`.trim()
  return name || '—'
}

const columns: DataColumn<Lead>[] = [
  { key: 'company_name', title: 'Company', sortable: true, render: (row) => row.company_name },
  { key: 'first_name', title: 'Contact', sortable: true, render: (row) => contactName(row) },
  { key: 'phone', title: 'Phone', sortable: true, render: (row) => shown(row.phone) },
  { key: 'city', title: 'City', sortable: true, render: (row) => shown(row.city) },
  { key: 'enquiry', title: 'Enquiry', render: (row) => row.enquiry },
]

export function LeadsPage() {
  const navigate = useNavigate()
  const table = useTableQuery('company_name')
  const params = toListParams(table.query)
  const leadsQuery = useLeads(params)
  const canAdd = useCan('leads.write')

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Typography variant="h5">Leads</Typography>
        {canAdd ? (
          <Button variant="contained" className="w-full sm:w-auto" onClick={() => navigate('/leads/new')}>
            Add lead
          </Button>
        ) : null}
      </div>
      {leadsQuery.isPending ? (
        <div className="flex justify-center p-8">
          <CircularProgress />
        </div>
      ) : null}
      {leadsQuery.isError ? <Alert severity="error">{leadsQuery.error.message}</Alert> : null}
      {leadsQuery.isSuccess ? (
        <DataTable
          columns={columns}
          rows={leadsQuery.data.items}
          rowKey={(row) => row.id}
          total={leadsQuery.data.total}
          page={table.query.page}
          pageSize={table.query.pageSize}
          search={table.search}
          sortField={table.query.sortField}
          sortOrder={table.query.sortOrder}
          searchPlaceholder="Company, name, email, phone, city, enquiry"
          emptyText={table.query.search ? 'No matching leads' : 'No leads yet'}
          onSearch={table.onSearch}
          onChange={table.onChange}
          onRowClick={(row) => navigate(`/leads/${row.id}`)}
        />
      ) : null}
    </div>
  )
}

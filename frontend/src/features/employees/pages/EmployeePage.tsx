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
import { EmployeeForm } from '@/features/employees/components/EmployeeForm'
import { toEmployeeInput, type Employee, type EmployeeInput } from '@/features/employees/employeeApi'
import { useCan, useSession } from '@/features/auth/useSession'
import { useDeleteEmployee, useEmployee, useUpdateEmployee } from '@/features/employees/useEmployees'
import { dayjs } from '@/utils/dayjs'

function DetailItem({ label, value, className }: { label: string; value: string; className?: string }) {
  return (
    <div className={className}>
      <Typography variant="body2" color="text.secondary">
        {label}
      </Typography>
      <Typography>{value}</Typography>
    </div>
  )
}

function EmployeeProfile({ employee }: { employee: Employee }) {
  return (
    <dl className="grid grid-cols-1 gap-4 md:grid-cols-2">
      <DetailItem label="First name" value={employee.first_name} />
      <DetailItem label="Last name" value={employee.last_name} />
      <DetailItem label="Email" value={employee.email} />
      <DetailItem label="Role" value={employee.role.name} />
      <DetailItem
        label="Date of joining"
        value={employee.joined_on ? dayjs(employee.joined_on).format('D MMM YYYY') : '—'}
      />
      <DetailItem
        label="Date of birth"
        value={employee.date_of_birth ? dayjs(employee.date_of_birth).format('D MMM YYYY') : '—'}
      />
      <DetailItem label="Phone" value={employee.phone} />
      <DetailItem label="Sign in" value={employee.can_sign_in ? 'Yes' : 'No password yet'} />
      <DetailItem label="Address" value={employee.address} className="md:col-span-2" />
      <DetailItem label="City" value={employee.city} />
      <DetailItem label="State" value={employee.state} />
      <DetailItem label="Country" value={employee.country} />
      <DetailItem label="Pincode" value={employee.pincode} />
    </dl>
  )
}

export function EmployeePage({ employeeId: employeeIdProp }: { employeeId?: string }) {
  const { employeeId: employeeIdParam = '' } = useParams()
  const employeeId = employeeIdProp ?? employeeIdParam
  const navigate = useNavigate()
  const session = useSession()
  const employeeQuery = useEmployee(employeeId)
  const updateEmployee = useUpdateEmployee(employeeId)
  const deleteEmployee = useDeleteEmployee()
  const canEdit = useCan('employees.write')
  const [editing, setEditing] = useState(false)
  const [confirmingDelete, setConfirmingDelete] = useState(false)
  const [loadedId, setLoadedId] = useState('')
  const [values, setValues] = useState<EmployeeInput | null>(null)
  const employee = employeeQuery.data
  const canDelete = canEdit && employee !== undefined && session.data?.employee_id !== employee.id

  if (employee && employee.id !== loadedId) {
    setLoadedId(employee.id)
    setValues(toEmployeeInput(employee))
    setEditing(false)
  }

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-4">
      {employeeQuery.isPending ? (
        <div className="flex justify-center p-8">
          <CircularProgress />
        </div>
      ) : null}
      {employeeQuery.isError ? <Alert severity="error">{employeeQuery.error.message}</Alert> : null}
      {employee && values ? (
        <>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <Typography variant="h5">{`${employee.first_name} ${employee.last_name}`.trim()}</Typography>
              <Typography color="text.secondary">{employee.job_title}</Typography>
            </div>
            {editing || (!canEdit && !canDelete) ? null : (
              <div className="flex flex-col gap-2 sm:flex-row">
                {canEdit ? (
                  <Button variant="outlined" className="w-full sm:w-auto" onClick={() => setEditing(true)}>
                    Edit
                  </Button>
                ) : null}
                {canDelete ? (
                  <Button
                    variant="outlined"
                    color="error"
                    className="w-full sm:w-auto"
                    onClick={() => {
                      deleteEmployee.reset()
                      setConfirmingDelete(true)
                    }}
                  >
                    Delete
                  </Button>
                ) : null}
              </div>
            )}
          </div>
          <div className="rounded-lg border border-slate-200 bg-white p-4">
            {editing ? (
              <EmployeeForm
                values={values}
                onChange={setValues}
                pending={updateEmployee.isPending}
                errorMessage={updateEmployee.isError ? updateEmployee.error.message : undefined}
                submitLabel="Save"
                onCancel={() => {
                  setValues(toEmployeeInput(employee))
                  setEditing(false)
                  updateEmployee.reset()
                }}
                onSubmit={(input) => {
                  updateEmployee.mutate(input, {
                    onSuccess(updated) {
                      setValues(toEmployeeInput(updated))
                      setEditing(false)
                    },
                  })
                }}
              />
            ) : (
              <EmployeeProfile employee={employee} />
            )}
          </div>
          <Dialog
            open={confirmingDelete}
            onClose={() => {
              if (!deleteEmployee.isPending) setConfirmingDelete(false)
            }}
            fullWidth
          >
            <DialogTitle>Delete employee</DialogTitle>
            <DialogContent className="flex flex-col gap-3">
              {deleteEmployee.isError ? <Alert severity="error">{deleteEmployee.error.message}</Alert> : null}
              <DialogContentText>
                Delete {`${employee.first_name} ${employee.last_name}`.trim()}? This removes their sign-in and
                attendance.
              </DialogContentText>
            </DialogContent>
            <DialogActions className="flex flex-col gap-2 px-4 pb-4 sm:flex-row">
              <Button
                variant="text"
                className="w-full sm:w-auto"
                disabled={deleteEmployee.isPending}
                onClick={() => setConfirmingDelete(false)}
              >
                Cancel
              </Button>
              <Button
                variant="contained"
                color="error"
                className="w-full sm:w-auto"
                loading={deleteEmployee.isPending}
                onClick={() => {
                  deleteEmployee.mutate(employee.id, {
                    onSuccess() {
                      setConfirmingDelete(false)
                      navigate('/employees')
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

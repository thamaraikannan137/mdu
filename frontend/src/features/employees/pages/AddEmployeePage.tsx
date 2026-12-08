import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Typography from '@mui/material/Typography'
import { EmployeeForm } from '@/features/employees/components/EmployeeForm'
import { emptyEmployeeInput, type EmployeeInput } from '@/features/employees/employeeApi'
import { useCreateEmployee, useRoles } from '@/features/employees/useEmployees'

export function AddEmployeePage() {
  const navigate = useNavigate()
  const createEmployee = useCreateEmployee()
  const rolesQuery = useRoles()
  const [values, setValues] = useState<EmployeeInput>(emptyEmployeeInput)

  useEffect(() => {
    if (values.role_id || !rolesQuery.data) return
    const employeeRole = rolesQuery.data.find((role) => role.name === 'Employee')
    if (!employeeRole) return
    setValues((current) => (current.role_id ? current : { ...current, role_id: employeeRole.id }))
  }, [rolesQuery.data, values.role_id])

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-4">
      <Typography variant="h5">Add employee</Typography>
      <div className="rounded-lg border border-slate-200 bg-white p-4">
        <EmployeeForm
          values={values}
          onChange={setValues}
          pending={createEmployee.isPending}
          errorMessage={createEmployee.isError ? createEmployee.error.message : undefined}
          submitLabel="Save"
          requirePassword
          onCancel={() => navigate('/employees')}
          onSubmit={(input) => {
            createEmployee.mutate(input, {
              onSuccess(employee) {
                navigate(`/employees/${employee.id}`)
              },
            })
          }}
        />
      </div>
    </div>
  )
}

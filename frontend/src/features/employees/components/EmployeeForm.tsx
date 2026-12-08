import { useState, type FormEvent } from 'react'
import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import { EmployeeFields, validateEmployee } from '@/features/employees/components/EmployeeFields'
import type { EmployeeInput } from '@/features/employees/employeeApi'

export type EmployeeFormProps = {
  values: EmployeeInput
  onChange: (values: EmployeeInput) => void
  onSubmit: (values: EmployeeInput) => void
  onCancel?: () => void
  pending: boolean
  errorMessage?: string
  submitLabel: string
  requirePassword?: boolean
}

export function EmployeeForm({
  values,
  onChange,
  onSubmit,
  onCancel,
  pending,
  errorMessage,
  submitLabel,
  requirePassword = false,
}: EmployeeFormProps) {
  const [formError, setFormError] = useState<string | null>(null)
  const message = formError ?? errorMessage ?? null

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const problem = validateEmployee(values, requirePassword)
    setFormError(problem)
    if (problem) return
    onSubmit(values)
  }

  return (
    <form className="flex flex-col gap-4" onSubmit={handleSubmit}>
      {message ? <Alert severity="error">{message}</Alert> : null}
      <EmployeeFields
        values={values}
        disabled={pending}
        requirePassword={requirePassword}
        onChange={(next) => {
          setFormError(null)
          onChange(next)
        }}
      />
      <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
        {onCancel ? (
          <Button type="button" variant="text" onClick={onCancel} disabled={pending} className="w-full sm:w-auto">
            Cancel
          </Button>
        ) : null}
        <Button type="submit" variant="contained" loading={pending} className="w-full sm:w-auto">
          {submitLabel}
        </Button>
      </div>
    </form>
  )
}

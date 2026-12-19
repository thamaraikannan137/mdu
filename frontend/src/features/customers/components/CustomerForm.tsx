import { useState, type FormEvent } from 'react'
import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import { CustomerFields, validateCustomer } from '@/features/customers/components/CustomerFields'
import type { CustomerInput } from '@/features/customers/customerApi'

export type CustomerFormProps = {
  values: CustomerInput
  onChange: (values: CustomerInput) => void
  onSubmit: (values: CustomerInput) => void
  onCancel?: () => void
  pending: boolean
  errorMessage?: string
  submitLabel: string
  loginEnabled?: boolean
}

export function CustomerForm({
  values,
  onChange,
  onSubmit,
  onCancel,
  pending,
  errorMessage,
  submitLabel,
  loginEnabled = false,
}: CustomerFormProps) {
  const [formError, setFormError] = useState<string | null>(null)
  const message = formError ?? errorMessage ?? null

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const problem = validateCustomer(values)
    setFormError(problem)
    if (problem) return
    onSubmit(values)
  }

  return (
    <form className="flex flex-col gap-4" onSubmit={handleSubmit}>
      {message ? <Alert severity="error">{message}</Alert> : null}
      <CustomerFields
        values={values}
        disabled={pending}
        loginEnabled={loginEnabled}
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

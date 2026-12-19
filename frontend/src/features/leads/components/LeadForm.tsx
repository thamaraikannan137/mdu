import { useState, type FormEvent } from 'react'
import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import { LeadFields, validateLead } from '@/features/leads/components/LeadFields'
import type { LeadInput } from '@/features/leads/leadApi'

export function LeadForm({
  values,
  onChange,
  onSubmit,
  onCancel,
  pending,
  errorMessage,
  submitLabel,
}: {
  values: LeadInput
  onChange: (values: LeadInput) => void
  onSubmit: (values: LeadInput) => void
  onCancel?: () => void
  pending: boolean
  errorMessage?: string
  submitLabel: string
}) {
  const [formError, setFormError] = useState<string | null>(null)
  const message = formError ?? errorMessage ?? null

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const problem = validateLead(values)
    setFormError(problem)
    if (problem) return
    onSubmit(values)
  }

  return (
    <form className="flex flex-col gap-4" onSubmit={handleSubmit}>
      {message ? <Alert severity="error">{message}</Alert> : null}
      <LeadFields
        values={values}
        disabled={pending}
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

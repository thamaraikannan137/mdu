import TextField from '@mui/material/TextField'
import type { LeadInput } from '@/features/leads/leadApi'

const phonePattern = /^\+?[0-9][0-9\s()-]{6,18}$/
const pincodePattern = /^\d{6}$/
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function validateLead(values: LeadInput): string | null {
  if (!values.company_name.trim()) return 'Enter a company name'
  if (!values.enquiry.trim()) return 'Enter the enquiry'
  if (values.email.trim() && !emailPattern.test(values.email.trim())) return 'Enter an email'
  if (values.phone.trim() && !phonePattern.test(values.phone.trim())) return 'Enter a valid phone number'
  if (values.pincode.trim() && !pincodePattern.test(values.pincode.trim())) return 'Enter a 6 digit pincode'
  return null
}

export function LeadFields({
  values,
  onChange,
  disabled = false,
}: {
  values: LeadInput
  onChange: (values: LeadInput) => void
  disabled?: boolean
}) {
  function setField(field: keyof LeadInput, value: string) {
    onChange({ ...values, [field]: value })
  }

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      <div className="md:col-span-2">
        <TextField
          label="Company"
          required
          fullWidth
          value={values.company_name}
          disabled={disabled}
          onChange={(event) => setField('company_name', event.target.value)}
        />
      </div>
      <TextField
        label="First name"
        fullWidth
        value={values.first_name}
        disabled={disabled}
        onChange={(event) => setField('first_name', event.target.value)}
      />
      <TextField
        label="Last name"
        fullWidth
        value={values.last_name}
        disabled={disabled}
        onChange={(event) => setField('last_name', event.target.value)}
      />
      <TextField
        label="Email"
        type="email"
        fullWidth
        value={values.email}
        disabled={disabled}
        onChange={(event) => setField('email', event.target.value)}
      />
      <TextField
        label="Phone"
        fullWidth
        value={values.phone}
        disabled={disabled}
        onChange={(event) => setField('phone', event.target.value)}
      />
      <div className="md:col-span-2">
        <TextField
          label="Enquiry"
          required
          fullWidth
          multiline
          minRows={3}
          value={values.enquiry}
          disabled={disabled}
          onChange={(event) => setField('enquiry', event.target.value)}
        />
      </div>
      <div className="md:col-span-2">
        <TextField
          label="Address"
          fullWidth
          value={values.address}
          disabled={disabled}
          onChange={(event) => setField('address', event.target.value)}
        />
      </div>
      <TextField
        label="City"
        fullWidth
        value={values.city}
        disabled={disabled}
        onChange={(event) => setField('city', event.target.value)}
      />
      <TextField
        label="State"
        fullWidth
        value={values.state}
        disabled={disabled}
        onChange={(event) => setField('state', event.target.value)}
      />
      <TextField
        label="Country"
        fullWidth
        value={values.country}
        disabled={disabled}
        onChange={(event) => setField('country', event.target.value)}
      />
      <TextField
        label="Pincode"
        fullWidth
        value={values.pincode}
        disabled={disabled}
        onChange={(event) => setField('pincode', event.target.value)}
      />
    </div>
  )
}

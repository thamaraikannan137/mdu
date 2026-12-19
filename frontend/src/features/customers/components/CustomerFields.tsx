import { useState, type MouseEvent } from 'react'
import IconButton from '@mui/material/IconButton'
import InputAdornment from '@mui/material/InputAdornment'
import TextField from '@mui/material/TextField'
import VisibilityIcon from '@mui/icons-material/Visibility'
import VisibilityOffIcon from '@mui/icons-material/VisibilityOff'
import type { CustomerInput } from '@/features/customers/customerApi'

const phonePattern = /^\+?[0-9][0-9\s()-]{6,18}$/
const pincodePattern = /^\d{6}$/
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function validateCustomer(values: CustomerInput): string | null {
  if (!values.company_name.trim()) return 'Enter a company name'
  if (values.email.trim() && !emailPattern.test(values.email.trim())) return 'Enter an email'
  if (values.phone.trim() && !phonePattern.test(values.phone.trim())) return 'Enter a valid phone number'
  if (values.pincode.trim() && !pincodePattern.test(values.pincode.trim())) return 'Enter a 6 digit pincode'
  if (!/^\d+$/.test(values.video_limit.trim()) || Number(values.video_limit) > 999) return 'Enter a video limit from 0 to 999'
  if (!/^\d+$/.test(values.poster_limit.trim()) || Number(values.poster_limit) > 999) return 'Enter a poster limit from 0 to 999'
  if (!/^\d+$/.test(values.spend_limit.trim()) || Number(values.spend_limit) > 10000000) {
    return 'Enter a spend limit from 0 to 10000000'
  }
  if (values.password.trim() && values.password.trim().length < 8) return 'Password must be at least 8 characters'
  if (values.password.trim() && !values.email.trim()) return 'Enter an email to enable login'
  return null
}

export type CustomerFieldsProps = {
  values: CustomerInput
  onChange: (values: CustomerInput) => void
  disabled?: boolean
  loginEnabled?: boolean
}

export function CustomerFields({ values, onChange, disabled = false, loginEnabled = false }: CustomerFieldsProps) {
  const [showPassword, setShowPassword] = useState(false)

  function setField(field: keyof CustomerInput, value: string) {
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
        label="Videos per month"
        required
        type="number"
        fullWidth
        value={values.video_limit}
        disabled={disabled}
        helperText="Target for each month"
        onChange={(event) => setField('video_limit', event.target.value)}
        slotProps={{ htmlInput: { min: 0, max: 999 } }}
      />
      <TextField
        label="Posters per month"
        required
        type="number"
        fullWidth
        value={values.poster_limit}
        disabled={disabled}
        helperText="Target for each month"
        onChange={(event) => setField('poster_limit', event.target.value)}
        slotProps={{ htmlInput: { min: 0, max: 999 } }}
      />
      <TextField
        label="Spend per month"
        required
        type="number"
        fullWidth
        value={values.spend_limit}
        disabled={disabled}
        helperText="Client expense target for each month"
        onChange={(event) => setField('spend_limit', event.target.value)}
        slotProps={{ htmlInput: { min: 0, max: 10000000 } }}
      />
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
        helperText="Used for customer sign in"
        onChange={(event) => setField('email', event.target.value)}
      />
      <TextField
        label="Password"
        type={showPassword ? 'text' : 'password'}
        fullWidth
        value={values.password}
        disabled={disabled}
        autoComplete="new-password"
        helperText={
          loginEnabled
            ? 'Leave blank to keep the current password.'
            : 'At least 8 characters. Leave blank if they should not sign in yet.'
        }
        onChange={(event) => setField('password', event.target.value)}
        slotProps={{
          input: {
            endAdornment: (
              <InputAdornment position="end">
                <IconButton
                  type="button"
                  edge="end"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  disabled={disabled}
                  onMouseDown={(event: MouseEvent<HTMLButtonElement>) => event.preventDefault()}
                  onClick={() => setShowPassword((current) => !current)}
                >
                  {showPassword ? <VisibilityOffIcon /> : <VisibilityIcon />}
                </IconButton>
              </InputAdornment>
            ),
          },
        }}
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

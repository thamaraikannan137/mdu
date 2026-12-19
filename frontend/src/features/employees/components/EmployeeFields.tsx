import { useState, type MouseEvent } from 'react'
import FormControl from '@mui/material/FormControl'
import IconButton from '@mui/material/IconButton'
import InputAdornment from '@mui/material/InputAdornment'
import InputLabel from '@mui/material/InputLabel'
import MenuItem from '@mui/material/MenuItem'
import Select from '@mui/material/Select'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import VisibilityIcon from '@mui/icons-material/Visibility'
import VisibilityOffIcon from '@mui/icons-material/VisibilityOff'
import { DatePicker } from '@mui/x-date-pickers/DatePicker'
import type { EmployeeInput } from '@/features/employees/employeeApi'
import { useRoles } from '@/features/employees/useEmployees'
import { dayjs } from '@/utils/dayjs'

const phonePattern = /^\+?[0-9][0-9\s()-]{6,18}$/
const pincodePattern = /^\d{6}$/
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function validateEmployee(values: EmployeeInput, requirePassword: boolean): string | null {
  if (!values.first_name.trim()) return 'Enter a first name'
  if (!values.last_name.trim()) return 'Enter a last name'
  if (!values.job_title.trim()) return 'Enter a job title'
  if (!values.joined_on) return 'Choose a date of joining'
  if (!values.date_of_birth) return 'Choose a date of birth'
  if (values.date_of_birth > dayjs().format('YYYY-MM-DD')) return 'Date of birth cannot be in the future'
  if (values.date_of_birth >= values.joined_on) return 'Date of birth must be before the date of joining'
  if (!emailPattern.test(values.email)) return 'Enter an email'
  if (!values.role_id) return 'Choose a role'
  if (requirePassword && values.password.length < 8) return 'Password must be at least 8 characters'
  if (!requirePassword && values.password.length > 0 && values.password.length < 8) {
    return 'Password must be at least 8 characters'
  }
  if (!phonePattern.test(values.phone)) return 'Enter a valid phone number'
  if (!values.address.trim()) return 'Enter an address'
  if (!values.city.trim()) return 'Enter a city'
  if (!values.state.trim()) return 'Enter a state'
  if (!values.country.trim()) return 'Enter a country'
  if (!pincodePattern.test(values.pincode)) return 'Enter a 6 digit pincode'
  return null
}

export type EmployeeFieldsProps = {
  values: EmployeeInput
  onChange: (values: EmployeeInput) => void
  disabled?: boolean
  requirePassword?: boolean
}

export function EmployeeFields({ values, onChange, disabled = false, requirePassword = false }: EmployeeFieldsProps) {
  const rolesQuery = useRoles()
  const roles = rolesQuery.data ?? []
  const selected = roles.find((role) => role.id === values.role_id)
  const [showPassword, setShowPassword] = useState(false)

  function setField(field: keyof EmployeeInput, value: string) {
    onChange({ ...values, [field]: value })
  }

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      <TextField
        label="First name"
        required
        fullWidth
        value={values.first_name}
        disabled={disabled}
        onChange={(event) => setField('first_name', event.target.value)}
      />
      <TextField
        label="Last name"
        required
        fullWidth
        value={values.last_name}
        disabled={disabled}
        onChange={(event) => setField('last_name', event.target.value)}
      />
      <TextField
        label="Job title"
        required
        fullWidth
        value={values.job_title}
        disabled={disabled}
        onChange={(event) => setField('job_title', event.target.value)}
      />
      <DatePicker
        label="Date of joining"
        value={values.joined_on ? dayjs(values.joined_on) : null}
        disabled={disabled}
        onChange={(value) => {
          setField('joined_on', value?.isValid() ? value.format('YYYY-MM-DD') : '')
        }}
        slotProps={{ textField: { required: true, fullWidth: true } }}
      />
      <DatePicker
        label="Date of birth"
        disableFuture
        maxDate={values.joined_on ? dayjs(values.joined_on).subtract(1, 'day') : dayjs()}
        value={values.date_of_birth ? dayjs(values.date_of_birth) : null}
        disabled={disabled}
        onChange={(value) => {
          setField('date_of_birth', value?.isValid() ? value.format('YYYY-MM-DD') : '')
        }}
        slotProps={{ textField: { required: true, fullWidth: true } }}
      />
      <TextField
        label="Email"
        type="email"
        required
        fullWidth
        value={values.email}
        disabled={disabled}
        onChange={(event) => setField('email', event.target.value)}
      />
      <TextField
        label="Phone"
        required
        fullWidth
        value={values.phone}
        disabled={disabled}
        onChange={(event) => setField('phone', event.target.value)}
      />
      <div className="md:col-span-2">
        <TextField
          label="Address"
          required
          fullWidth
          value={values.address}
          disabled={disabled}
          onChange={(event) => setField('address', event.target.value)}
        />
      </div>
      <TextField
        label="City"
        required
        fullWidth
        value={values.city}
        disabled={disabled}
        onChange={(event) => setField('city', event.target.value)}
      />
      <TextField
        label="State"
        required
        fullWidth
        value={values.state}
        disabled={disabled}
        onChange={(event) => setField('state', event.target.value)}
      />
      <TextField
        label="Country"
        required
        fullWidth
        value={values.country}
        disabled={disabled}
        onChange={(event) => setField('country', event.target.value)}
      />
      <TextField
        label="Pincode"
        required
        fullWidth
        value={values.pincode}
        disabled={disabled}
        onChange={(event) => setField('pincode', event.target.value)}
      />
      <FormControl fullWidth required disabled={disabled || rolesQuery.isPending}>
        <InputLabel id="employee-role">Role</InputLabel>
        <Select
          labelId="employee-role"
          label="Role"
          value={values.role_id}
          onChange={(event) => setField('role_id', event.target.value)}
        >
          {roles.map((role) => (
            <MenuItem key={role.id} value={role.id}>
              {role.name}
            </MenuItem>
          ))}
        </Select>
      </FormControl>
      <TextField
        label="Password"
        type={showPassword ? 'text' : 'password'}
        required={requirePassword}
        fullWidth
        value={values.password}
        disabled={disabled}
        autoComplete="new-password"
        helperText={
          requirePassword
            ? 'At least 8 characters. This is how they sign in.'
            : 'Leave blank to keep the current password.'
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
      {selected ? (
        <Typography variant="body2" color="text.secondary" className="md:col-span-2">
          {selected.description}
        </Typography>
      ) : null}
    </div>
  )
}

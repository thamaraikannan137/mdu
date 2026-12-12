import { useEffect, useState } from 'react'
import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import CircularProgress from '@mui/material/CircularProgress'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { useCan } from '@/features/auth/useSession'
import { toCompanyInput, type CompanyInput } from '@/features/company/companyApi'
import { useCompany, useSaveCompany } from '@/features/company/useCompany'

const gstinPattern = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/
const phonePattern = /^\+?[0-9][0-9\s()-]{6,18}$/
const pincodePattern = /^\d{6}$/
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function validate(values: CompanyInput): string | null {
  if (!values.company_name.trim()) return 'Enter a company name'
  const gstin = values.gstin.trim().toUpperCase()
  if (!gstinPattern.test(gstin)) return 'Enter a 15 character GSTIN'
  if (values.email.trim() && !emailPattern.test(values.email.trim())) return 'Enter an email'
  if (values.phone.trim() && !phonePattern.test(values.phone.trim())) return 'Enter a valid phone number'
  if (values.pincode.trim() && !pincodePattern.test(values.pincode.trim())) return 'Enter a 6 digit pincode'
  return null
}

export function CompanyPage() {
  const canWrite = useCan('company.write')
  const company = useCompany()
  const save = useSaveCompany()
  const [values, setValues] = useState<CompanyInput | null>(null)
  const [formError, setFormError] = useState<string | null>(null)

  useEffect(() => {
    if (company.data) setValues(toCompanyInput(company.data))
  }, [company.data])

  function setField(field: keyof CompanyInput, value: string) {
    setValues((current) => (current ? { ...current, [field]: value } : current))
    setFormError(null)
  }

  function onSave() {
    if (!values) return
    const error = validate(values)
    if (error) {
      setFormError(error)
      return
    }
    save.mutate(values, { onSuccess: () => setFormError(null) })
  }

  return (
    <div className="flex w-full flex-col gap-4">
      <div>
        <Typography variant="h5">mdusofttech</Typography>
        <Typography color="text.secondary">Company details</Typography>
      </div>
      {company.isPending ? (
        <div className="flex justify-center p-8">
          <CircularProgress />
        </div>
      ) : null}
      {company.isError ? <Alert severity="error">{company.error.message}</Alert> : null}
      {values ? (
        <div className="grid grid-cols-1 gap-4 rounded-lg border border-slate-200 bg-white p-4 md:grid-cols-2 md:p-6">
          {formError ? (
            <div className="md:col-span-2">
              <Alert severity="error">{formError}</Alert>
            </div>
          ) : null}
          {save.isError ? (
            <div className="md:col-span-2">
              <Alert severity="error">{save.error.message}</Alert>
            </div>
          ) : null}
          {save.isSuccess && !formError ? (
            <div className="md:col-span-2">
              <Alert severity="success">Company details saved</Alert>
            </div>
          ) : null}
          <div className="md:col-span-2">
            <TextField
              label="Company"
              required
              fullWidth
              value={values.company_name}
              disabled={!canWrite || save.isPending}
              onChange={(event) => setField('company_name', event.target.value)}
            />
          </div>
          <TextField
            label="GSTIN"
            required
            fullWidth
            value={values.gstin}
            disabled={!canWrite || save.isPending}
            helperText="15 characters, for example 33AAAAA0000A1Z5"
            onChange={(event) => setField('gstin', event.target.value.toUpperCase())}
            slotProps={{ htmlInput: { maxLength: 15 } }}
          />
          <TextField
            label="Email"
            fullWidth
            value={values.email}
            disabled={!canWrite || save.isPending}
            onChange={(event) => setField('email', event.target.value)}
          />
          <TextField
            label="Phone"
            fullWidth
            value={values.phone}
            disabled={!canWrite || save.isPending}
            onChange={(event) => setField('phone', event.target.value)}
          />
          <TextField
            label="Pincode"
            fullWidth
            value={values.pincode}
            disabled={!canWrite || save.isPending}
            onChange={(event) => setField('pincode', event.target.value)}
            slotProps={{ htmlInput: { maxLength: 6 } }}
          />
          <div className="md:col-span-2">
            <TextField
              label="Address"
              fullWidth
              value={values.address}
              disabled={!canWrite || save.isPending}
              onChange={(event) => setField('address', event.target.value)}
            />
          </div>
          <TextField
            label="City"
            fullWidth
            value={values.city}
            disabled={!canWrite || save.isPending}
            onChange={(event) => setField('city', event.target.value)}
          />
          <TextField
            label="State"
            fullWidth
            value={values.state}
            disabled={!canWrite || save.isPending}
            onChange={(event) => setField('state', event.target.value)}
          />
          <TextField
            label="Country"
            fullWidth
            value={values.country}
            disabled={!canWrite || save.isPending}
            onChange={(event) => setField('country', event.target.value)}
          />
          {canWrite ? (
            <div className="md:col-span-2">
              <Button variant="contained" loading={save.isPending} onClick={onSave}>
                Save
              </Button>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}

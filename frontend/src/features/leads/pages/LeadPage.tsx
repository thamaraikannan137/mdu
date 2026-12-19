import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import CircularProgress from '@mui/material/CircularProgress'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { useCan } from '@/features/auth/useSession'
import { LeadForm } from '@/features/leads/components/LeadForm'
import { toLeadInput, type Lead, type LeadInput } from '@/features/leads/leadApi'
import { useConvertLead, useDeleteLead, useLead, useUpdateLead } from '@/features/leads/useLeads'

function shown(value: string | null): string {
  return value && value.trim() ? value : '—'
}

function DetailItem({ label, value, className }: { label: string; value: string; className?: string }) {
  return (
    <div className={className}>
      <Typography variant="body2" color="text.secondary">
        {label}
      </Typography>
      <Typography className="break-words">{value}</Typography>
    </div>
  )
}

function LeadProfile({ lead }: { lead: Lead }) {
  return (
    <dl className="grid grid-cols-1 gap-4 md:grid-cols-2">
      <DetailItem label="Company" value={lead.company_name} className="md:col-span-2" />
      <DetailItem label="First name" value={shown(lead.first_name)} />
      <DetailItem label="Last name" value={shown(lead.last_name)} />
      <DetailItem label="Email" value={shown(lead.email)} />
      <DetailItem label="Phone" value={shown(lead.phone)} />
      <DetailItem label="Enquiry" value={lead.enquiry} className="md:col-span-2" />
      <DetailItem label="Address" value={shown(lead.address)} className="md:col-span-2" />
      <DetailItem label="City" value={shown(lead.city)} />
      <DetailItem label="State" value={shown(lead.state)} />
      <DetailItem label="Country" value={shown(lead.country)} />
      <DetailItem label="Pincode" value={shown(lead.pincode)} />
    </dl>
  )
}

function limitProblem(video: string, poster: string, spend: string): string | null {
  if (!/^\d+$/.test(video.trim()) || Number(video) > 999) return 'Enter a video limit from 0 to 999'
  if (!/^\d+$/.test(poster.trim()) || Number(poster) > 999) return 'Enter a poster limit from 0 to 999'
  if (!/^\d+$/.test(spend.trim()) || Number(spend) > 10000000) return 'Enter a spend limit from 0 to 10000000'
  return null
}

export function LeadPage() {
  const { leadId = '' } = useParams()
  const navigate = useNavigate()
  const leadQuery = useLead(leadId)
  const updateLead = useUpdateLead(leadId)
  const convertLead = useConvertLead(leadId)
  const deleteLead = useDeleteLead()
  const canEdit = useCan('leads.write')
  const canConvert = canEdit && useCan('customers.write')
  const [editing, setEditing] = useState(false)
  const [confirmingDelete, setConfirmingDelete] = useState(false)
  const [converting, setConverting] = useState(false)
  const [videoLimit, setVideoLimit] = useState('')
  const [posterLimit, setPosterLimit] = useState('')
  const [spendLimit, setSpendLimit] = useState('')
  const [convertError, setConvertError] = useState<string | null>(null)
  const [loadedId, setLoadedId] = useState('')
  const [values, setValues] = useState<LeadInput | null>(null)
  const lead = leadQuery.data

  if (lead && lead.id !== loadedId) {
    setLoadedId(lead.id)
    setValues(toLeadInput(lead))
    setEditing(false)
  }

  function openConvert() {
    convertLead.reset()
    setVideoLimit('')
    setPosterLimit('')
    setSpendLimit('')
    setConvertError(null)
    setConverting(true)
  }

  function submitConvert() {
    const problem = limitProblem(videoLimit, posterLimit, spendLimit)
    setConvertError(problem)
    if (problem) return
    convertLead.mutate(
      {
        video_limit: Number(videoLimit),
        poster_limit: Number(posterLimit),
        spend_limit: Number(spendLimit),
      },
      {
        onSuccess(converted) {
          setConverting(false)
          if (converted.customer_id) navigate(`/customers/${converted.customer_id}`)
        },
      },
    )
  }

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-4">
      {leadQuery.isPending ? (
        <div className="flex justify-center p-8">
          <CircularProgress />
        </div>
      ) : null}
      {leadQuery.isError ? <Alert severity="error">{leadQuery.error.message}</Alert> : null}
      {lead && values ? (
        <>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <Typography variant="h5">{lead.company_name}</Typography>
              <Typography color="text.secondary">
                {lead.status === 'converted' ? 'Converted to a customer' : 'Enquiry'}
              </Typography>
            </div>
            {editing ? null : (
              <div className="flex flex-col gap-2 sm:flex-row">
                {lead.status === 'converted' && lead.customer_id ? (
                  <Button
                    variant="contained"
                    className="w-full sm:w-auto"
                    onClick={() => navigate(`/customers/${lead.customer_id}`)}
                  >
                    Open customer
                  </Button>
                ) : null}
                {lead.status === 'enquiry' && canConvert ? (
                  <Button variant="contained" className="w-full sm:w-auto" onClick={openConvert}>
                    Convert to customer
                  </Button>
                ) : null}
                {lead.status === 'enquiry' && canEdit ? (
                  <Button variant="outlined" className="w-full sm:w-auto" onClick={() => setEditing(true)}>
                    Edit
                  </Button>
                ) : null}
                {canEdit ? (
                  <Button
                    variant="outlined"
                    color="error"
                    className="w-full sm:w-auto"
                    onClick={() => {
                      deleteLead.reset()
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
              <LeadForm
                values={values}
                onChange={setValues}
                pending={updateLead.isPending}
                errorMessage={updateLead.isError ? updateLead.error.message : undefined}
                submitLabel="Save"
                onCancel={() => {
                  setValues(toLeadInput(lead))
                  setEditing(false)
                  updateLead.reset()
                }}
                onSubmit={(input) => {
                  updateLead.mutate(input, {
                    onSuccess(updated) {
                      setValues(toLeadInput(updated))
                      setEditing(false)
                    },
                  })
                }}
              />
            ) : (
              <LeadProfile lead={lead} />
            )}
          </div>
          <Dialog open={converting} onClose={() => !convertLead.isPending && setConverting(false)} fullWidth>
            <DialogTitle>Convert to customer</DialogTitle>
            <DialogContent className="flex flex-col gap-3">
              {convertError || convertLead.isError ? (
                <Alert severity="error">{convertError ?? convertLead.error?.message}</Alert>
              ) : null}
              <Typography variant="body2" color="text.secondary">
                {lead.company_name} will become a customer. Set the monthly targets.
              </Typography>
              <TextField
                label="Videos per month"
                type="number"
                required
                fullWidth
                value={videoLimit}
                onChange={(event) => setVideoLimit(event.target.value)}
              />
              <TextField
                label="Posters per month"
                type="number"
                required
                fullWidth
                value={posterLimit}
                onChange={(event) => setPosterLimit(event.target.value)}
              />
              <TextField
                label="Spend per month"
                type="number"
                required
                fullWidth
                value={spendLimit}
                onChange={(event) => setSpendLimit(event.target.value)}
              />
            </DialogContent>
            <DialogActions className="flex flex-col gap-2 px-4 pb-4 sm:flex-row">
              <Button
                variant="text"
                className="w-full sm:w-auto"
                disabled={convertLead.isPending}
                onClick={() => setConverting(false)}
              >
                Cancel
              </Button>
              <Button
                variant="contained"
                className="w-full sm:w-auto"
                loading={convertLead.isPending}
                onClick={submitConvert}
              >
                Convert
              </Button>
            </DialogActions>
          </Dialog>
          <Dialog
            open={confirmingDelete}
            onClose={() => {
              if (!deleteLead.isPending) setConfirmingDelete(false)
            }}
            fullWidth
          >
            <DialogTitle>Delete lead</DialogTitle>
            <DialogContent className="flex flex-col gap-3">
              {deleteLead.isError ? <Alert severity="error">{deleteLead.error.message}</Alert> : null}
              <Typography>Delete {lead.company_name}? This removes the enquiry.</Typography>
            </DialogContent>
            <DialogActions className="flex flex-col gap-2 px-4 pb-4 sm:flex-row">
              <Button
                variant="text"
                className="w-full sm:w-auto"
                disabled={deleteLead.isPending}
                onClick={() => setConfirmingDelete(false)}
              >
                Cancel
              </Button>
              <Button
                variant="contained"
                color="error"
                className="w-full sm:w-auto"
                loading={deleteLead.isPending}
                onClick={() => {
                  deleteLead.mutate(lead.id, {
                    onSuccess() {
                      setConfirmingDelete(false)
                      navigate('/leads')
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

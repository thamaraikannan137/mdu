import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Typography from '@mui/material/Typography'
import { LeadForm } from '@/features/leads/components/LeadForm'
import { emptyLeadInput, type LeadInput } from '@/features/leads/leadApi'
import { useCreateLead } from '@/features/leads/useLeads'

export function AddLeadPage() {
  const navigate = useNavigate()
  const createLead = useCreateLead()
  const [values, setValues] = useState<LeadInput>(emptyLeadInput)

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-4">
      <Typography variant="h5">Add lead</Typography>
      <div className="rounded-lg border border-slate-200 bg-white p-4">
        <LeadForm
          values={values}
          onChange={setValues}
          pending={createLead.isPending}
          errorMessage={createLead.isError ? createLead.error.message : undefined}
          submitLabel="Save"
          onCancel={() => navigate('/leads')}
          onSubmit={(input) => {
            createLead.mutate(input, {
              onSuccess(lead) {
                navigate(`/leads/${lead.id}`)
              },
            })
          }}
        />
      </div>
    </div>
  )
}

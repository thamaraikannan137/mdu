import Typography from '@mui/material/Typography'
import { MoneySection } from '@/features/money/components/MoneySection'
import { useCan } from '@/features/auth/useSession'

export function MoneyPage() {
  const canWrite = useCan('money.write')
  return (
    <div className="flex w-full flex-col gap-4">
      <Typography variant="h5">Money</Typography>
      <MoneySection canWrite={canWrite} />
    </div>
  )
}

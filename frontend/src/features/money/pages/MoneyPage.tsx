import { MoneySection } from '@/features/money/components/MoneySection'
import { useCan } from '@/features/auth/useSession'

export function MoneyPage() {
  const canWrite = useCan('money.write')
  return <MoneySection canWrite={canWrite} pageHeader />
}

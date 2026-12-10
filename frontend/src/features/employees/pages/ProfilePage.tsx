import Alert from '@mui/material/Alert'
import CircularProgress from '@mui/material/CircularProgress'
import Typography from '@mui/material/Typography'
import { useSession } from '@/features/auth/useSession'
import { EmployeePage } from '@/features/employees/pages/EmployeePage'

export function ProfilePage() {
  const session = useSession()

  if (session.isPending) {
    return (
      <div className="flex justify-center p-8">
        <CircularProgress />
      </div>
    )
  }

  if (session.isError) {
    return <Alert severity="error">{session.error.message}</Alert>
  }

  if (!session.data?.employee_id) {
    return <Typography color="text.secondary">Your account is not linked to an employee profile</Typography>
  }

  return <EmployeePage employeeId={session.data.employee_id} />
}

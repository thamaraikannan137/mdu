import Typography from '@mui/material/Typography'
import { LoginForm } from '@/features/auth/components/LoginForm'

export function LoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center p-4">
      <div className="w-full max-w-sm">
        <Typography variant="h5" className="mb-6 text-center">
          mdu
        </Typography>
        <LoginForm />
      </div>
    </main>
  )
}

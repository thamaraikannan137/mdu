import { LoginForm } from '@/features/auth/components/LoginForm'
import { BrandMark } from '@/components/BrandMark'

export function LoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 p-4">
      <div className="w-full max-w-sm rounded-xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="mb-6">
          <BrandMark large />
        </div>
        <LoginForm />
      </div>
    </main>
  )
}

import type { ReactNode } from 'react'
import CircularProgress from '@mui/material/CircularProgress'
import { Navigate } from 'react-router-dom'
import { useSession } from '@/features/auth/useSession'
import { getAccessToken } from '@/services/token'

export function GuestOnly({ children }: { children: ReactNode }) {
  if (getAccessToken()) return <Navigate to="/dashboard" replace />
  return children
}

export function HomeRedirect() {
  return <Navigate to={getAccessToken() ? '/dashboard' : '/login'} replace />
}

export function RequirePortal({ children }: { children: ReactNode }) {
  const session = useSession()
  if (!getAccessToken()) return <Navigate to="/login" replace />
  if (session.isPending) {
    return (
      <div className="flex justify-center p-8">
        <CircularProgress />
      </div>
    )
  }
  if (session.isError || !session.data?.customer_id || !session.data.permissions.includes('portal.read')) {
    return <Navigate to="/dashboard" replace />
  }
  return children
}

export function RequireStaff({ children }: { children: ReactNode }) {
  const session = useSession()
  if (!getAccessToken()) return <Navigate to="/login" replace />
  if (session.isPending) {
    return (
      <div className="flex justify-center p-8">
        <CircularProgress />
      </div>
    )
  }
  if (session.data?.customer_id) return <Navigate to="/dashboard" replace />
  return children
}

export function RequirePermission({ permission, children }: { permission: string; children: ReactNode }) {
  const session = useSession()
  if (!getAccessToken()) return <Navigate to="/login" replace />
  if (session.isPending) {
    return (
      <div className="flex justify-center p-8">
        <CircularProgress />
      </div>
    )
  }
  if (session.isError || !session.data?.permissions.includes(permission)) {
    return <Navigate to="/dashboard" replace />
  }
  return children
}

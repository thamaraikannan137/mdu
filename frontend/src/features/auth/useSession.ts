import { useQuery } from '@tanstack/react-query'
import { authKeys } from '@/features/auth/authKeys'
import { fetchSession } from '@/features/auth/authApi'
import { getAccessToken } from '@/services/token'

export function useSession() {
  return useQuery({
    queryKey: authKeys.session(),
    queryFn: fetchSession,
    enabled: Boolean(getAccessToken()),
  })
}

export function useCan(permission: string): boolean {
  const session = useSession()
  return session.data?.permissions.includes(permission) ?? false
}

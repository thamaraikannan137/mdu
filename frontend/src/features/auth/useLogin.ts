import { useMutation, useQueryClient } from '@tanstack/react-query'
import { setAccessToken } from '@/services/token'
import { authKeys } from '@/features/auth/authKeys'
import { login, type Credentials, type LoginResult } from '@/features/auth/authApi'

export function useLogin() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (credentials: Credentials) => login(credentials),
    onSuccess(result: LoginResult) {
      setAccessToken(result.access_token)
      queryClient.setQueryData(authKeys.session(), {
        user: result.user,
        employee_id: result.employee_id,
        employee_name: result.employee_name,
        customer_id: result.customer_id,
        customer_name: result.customer_name,
        role: result.role,
        permissions: result.permissions,
      })
    },
  })
}

import { useQuery } from '@tanstack/react-query'
import {
  fetchPortalDashboard,
  fetchPortalNotes,
  fetchPortalPayments,
  fetchPortalProgress,
} from '@/features/portal/portalApi'
import { portalKeys } from '@/features/portal/portalKeys'

export function usePortalDashboard(month: string) {
  return useQuery({
    queryKey: portalKeys.dashboard(month),
    queryFn: () => fetchPortalDashboard(month),
    enabled: month !== '',
  })
}

export function usePortalProgress(month: string) {
  return useQuery({
    queryKey: portalKeys.progress(month),
    queryFn: () => fetchPortalProgress(month),
    enabled: month !== '',
  })
}

export function usePortalNotes(month: string) {
  return useQuery({
    queryKey: portalKeys.notes(month),
    queryFn: () => fetchPortalNotes(month),
    enabled: month !== '',
  })
}

export function usePortalPayments() {
  return useQuery({
    queryKey: portalKeys.payments(),
    queryFn: fetchPortalPayments,
  })
}

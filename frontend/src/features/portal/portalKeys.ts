export const portalKeys = {
  all: ['portal'] as const,
  dashboard: (month: string) => [...portalKeys.all, 'dashboard', month] as const,
  progress: (month: string) => [...portalKeys.all, 'progress', month] as const,
  notes: (month: string) => [...portalKeys.all, 'notes', month] as const,
  payments: () => [...portalKeys.all, 'payments'] as const,
}

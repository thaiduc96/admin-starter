import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, unwrap } from '@/api/client'
import type { NotificationSearch } from './search'

const NOTIFICATIONS_KEY = ['notifications']

export const useNotifications = (query: NotificationSearch, refreshEveryMs?: number) =>
  useQuery({
    queryKey: [...NOTIFICATIONS_KEY, query],
    queryFn: () => unwrap(api.GET('/notifications', { params: { query } })),
    placeholderData: keepPreviousData,
    refetchInterval: refreshEveryMs,
  })

function useRefresh() {
  const queryClient = useQueryClient()
  return () => queryClient.invalidateQueries({ queryKey: NOTIFICATIONS_KEY })
}

export function useReadNotification() {
  const refresh = useRefresh()
  return useMutation({
    mutationFn: (id: string) => api.POST('/notifications/{id}/read', { params: { path: { id } } }),
    onSuccess: refresh,
  })
}

export function useReadAllNotifications() {
  const refresh = useRefresh()
  return useMutation({
    mutationFn: () => api.POST('/notifications/read-all'),
    onSuccess: refresh,
  })
}

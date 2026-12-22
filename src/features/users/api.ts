import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, unwrap } from '@/api/client'
import type { UserInput } from '@/api/types'
import type { UserSearch } from './search'

const USERS_KEY = ['users']

export const useUsers = (query: UserSearch) =>
  useQuery({
    queryKey: [...USERS_KEY, query],
    queryFn: () => unwrap(api.GET('/users', { params: { query } })),
    placeholderData: keepPreviousData,
  })

export const useUser = (id: string) =>
  useQuery({
    queryKey: ['user', id],
    // A form must start from what is stored now, never from an older copy.
    gcTime: 0,
    staleTime: Infinity,
    queryFn: async () => (await unwrap(api.GET('/users/{id}', { params: { path: { id } } }))).data,
  })

/** `me` too: the user may have edited their own account. */
function useRefresh() {
  const queryClient = useQueryClient()
  return () =>
    Promise.all(
      [USERS_KEY, ['roles'], ['me'], ['dashboard'], ['activity']].map((queryKey) =>
        queryClient.invalidateQueries({ queryKey }),
      ),
    )
}

export function useSaveUser(id: string | undefined) {
  const refresh = useRefresh()
  return useMutation({
    meta: { showsFieldErrors: true },
    mutationFn: (body: UserInput) =>
      unwrap(
        id === undefined
          ? api.POST('/users', { body })
          : api.PUT('/users/{id}', { params: { path: { id } }, body }),
      ),
    onSuccess: refresh,
  })
}

export function useDeleteUser() {
  const refresh = useRefresh()
  return useMutation({
    mutationFn: (id: string) => api.DELETE('/users/{id}', { params: { path: { id } } }),
    onSuccess: refresh,
  })
}

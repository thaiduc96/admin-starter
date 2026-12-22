import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, unwrap } from '@/api/client'
import type { RoleInput } from '@/api/types'

const ROLES_KEY = ['roles']

export const useRoles = () =>
  useQuery({ queryKey: ROLES_KEY, queryFn: async () => (await unwrap(api.GET('/roles'))).data })

/** A changed role may change what the signed-in user can do, and the names on the user list. */
function useRefresh() {
  const queryClient = useQueryClient()
  return () =>
    Promise.all(
      [ROLES_KEY, ['users'], ['me'], ['activity']].map((queryKey) =>
        queryClient.invalidateQueries({ queryKey }),
      ),
    )
}

export function useSaveRole(id: string | undefined) {
  const refresh = useRefresh()
  return useMutation({
    meta: { showsFieldErrors: true },
    mutationFn: (body: RoleInput) =>
      unwrap(
        id === undefined
          ? api.POST('/roles', { body })
          : api.PUT('/roles/{id}', { params: { path: { id } }, body }),
      ),
    onSuccess: refresh,
  })
}

export function useDeleteRole() {
  const refresh = useRefresh()
  return useMutation({
    mutationFn: (id: string) => api.DELETE('/roles/{id}', { params: { path: { id } } }),
    onSuccess: refresh,
  })
}

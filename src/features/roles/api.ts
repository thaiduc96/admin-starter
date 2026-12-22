import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, ApiError, unwrap } from '@/api/client'
import type { Role, RoleInput } from '@/api/types'
import i18n from '@/app/i18n'
import { READ_FOR_FORM } from '@/lib/read-for-form'

const ROLES_KEY = ['roles']

const readRoles = async () => (await unwrap(api.GET('/roles'))).data

export const useRoles = () => useQuery({ queryKey: ROLES_KEY, queryFn: readRoles })

/** The API has no address for one role, so the form reads them all again. */
export const useStoredRole = (id: string | undefined) =>
  useQuery({
    queryKey: ['stored-role', id],
    enabled: id !== undefined,
    queryFn: async () => {
      const role = (await readRoles()).find((candidate) => candidate.id === id)
      if (!role) throw new ApiError(404, 'not_found', i18n.t('errors.recordNotFound'))
      return role
    },
    ...READ_FOR_FORM,
  })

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

/** Creates a role, or changes the given one. */
export function useSaveRole(role: Role | undefined) {
  const refresh = useRefresh()
  return useMutation({
    meta: { showsFieldErrors: true },
    mutationFn: (input: RoleInput) => {
      const body = { ...input, seen_updated_at: role?.updated_at }
      return unwrap(
        role
          ? api.PUT('/roles/{id}', { params: { path: { id: role.id } }, body })
          : api.POST('/roles', { body }),
      )
    },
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

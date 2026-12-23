import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, unwrap } from '@/api/client'
import type { User, UserInput } from '@/api/types'
import { exportQuery } from '@/components/data-table/use-list-export'
import { READ_FOR_FORM } from '@/lib/read-for-form'
import type { UserSearch } from './search'

const USERS_KEY = ['users']

export const useUsers = (query: UserSearch) =>
  useQuery({
    queryKey: [...USERS_KEY, query],
    queryFn: () => unwrap(api.GET('/users', { params: { query } })),
    placeholderData: keepPreviousData,
  })

/** The accounts of a filtered list as a file, or only the given ones. For `useDownload`. */
export const requestUserSheet = (search: UserSearch, ids?: readonly string[]) =>
  api.GET('/users/export', { params: { query: exportQuery(search, ids) }, parseAs: 'blob' })

export const useUser = (id: string) =>
  useQuery({
    queryKey: ['user', id],
    queryFn: async () => (await unwrap(api.GET('/users/{id}', { params: { path: { id } } }))).data,
    ...READ_FOR_FORM,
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

/** Creates an account, or changes the given one. */
export function useSaveUser(user: User | undefined) {
  const refresh = useRefresh()
  return useMutation({
    meta: { showsFieldErrors: true },
    mutationFn: (input: UserInput) => {
      const body = { ...input, version: user?.version }
      return unwrap(
        user
          ? api.PUT('/users/{id}', { params: { path: { id: user.id } }, body })
          : api.POST('/users', { body }),
      )
    },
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

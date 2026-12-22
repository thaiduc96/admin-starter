import { queryOptions, useMutation, useQueryClient } from '@tanstack/react-query'
import { createContext, use, type ReactNode } from 'react'
import { api, ApiError, unwrap } from '@/api/client'
import type { Me, Permission } from '@/api/types'
import { ME_KEY } from './auth-keys'

/** The signed-in account, or null for a guest. */
export const meQuery = queryOptions({
  queryKey: ME_KEY,
  staleTime: 60_000,
  queryFn: async (): Promise<Me | null> => {
    try {
      return (await unwrap(api.GET('/auth/me'))).data
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) return null
      throw error
    }
  },
})

/** Given by the layout, so a page never renders without an account, not even while the session ends. */
export const MeContext = createContext<Me | null>(null)

export function useMe(): Me {
  const me = use(MeContext)
  if (!me) throw new Error('useMe is for pages behind the login')
  return me
}

export const isAllowed = (me: Me, anyOf: readonly Permission[]) =>
  anyOf.length === 0 || me.permissions.some((permission) => anyOf.includes(permission))

/** Hides what the user may not do. The backend still checks every request. */
export function useCan(permission: Permission): boolean {
  return useMe().permissions.includes(permission)
}

export function Can({ permission, children }: { permission: Permission; children: ReactNode }) {
  return useCan(permission) ? children : null
}

export function useLogout() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => api.POST('/auth/logout'),
    onSuccess: () => {
      // Nothing of this account may show up for the next one.
      queryClient.removeQueries({ predicate: ({ queryKey }) => queryKey[0] !== ME_KEY[0] })
      queryClient.setQueryData(ME_KEY, null)
    },
  })
}

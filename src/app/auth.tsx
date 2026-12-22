import { useMutation, useQueryClient } from '@tanstack/react-query'
import { createContext, use, type ReactNode } from 'react'
import { api, isSignedOut } from '@/api/client'
import type { Me, Permission } from '@/api/types'
import { forgetAccount } from './session'

/** Given by the layout, so a page never renders without an account, not even after the session has ended. */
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
    mutationFn: async () => {
      try {
        await api.POST('/auth/logout')
      } catch (error) {
        // The session had ended already, which is what the user asked for.
        if (!isSignedOut(error)) throw error
      }
    },
    onSuccess: () => forgetAccount(queryClient),
  })
}

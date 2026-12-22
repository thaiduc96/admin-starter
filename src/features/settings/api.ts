import { useMutation, useQueryClient } from '@tanstack/react-query'
import { api, unwrap } from '@/api/client'
import { ME_KEY } from '@/app/auth-keys'

export function useUpdateMe() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (body: { name?: string; accent_color?: string | null }) =>
      unwrap(api.PATCH('/auth/me', { body })),
    onSuccess: ({ data }) => queryClient.setQueryData(ME_KEY, data),
  })
}

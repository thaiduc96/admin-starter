import { useMutation, useQueryClient } from '@tanstack/react-query'
import { api, unwrap } from '@/api/client'
import { uploadImage } from '@/api/upload'
import { ME_KEY } from '@/app/auth-keys'

interface ProfileChange {
  name?: string
  accent_color?: string | null
  avatar_id?: string | null
}

const updateMe = (body: ProfileChange) => unwrap(api.PATCH('/auth/me', { body }))

/** `isForm`: the caller puts the messages of a rejected input on its own fields. */
export function useUpdateMe({ isForm = false } = {}) {
  const queryClient = useQueryClient()
  return useMutation({
    meta: { showsFieldErrors: isForm },
    mutationFn: updateMe,
    onSuccess: ({ data }) => queryClient.setQueryData(ME_KEY, data),
  })
}

/** Takes a new picture for the own account, or null to remove the current one. */
export function useChangeAvatar() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (picture: File | null) =>
      updateMe({ avatar_id: picture && (await uploadImage(picture)).id }),
    onSuccess: ({ data }) => queryClient.setQueryData(ME_KEY, data),
  })
}

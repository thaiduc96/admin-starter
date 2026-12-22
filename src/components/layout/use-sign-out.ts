import { useLogout } from '@/app/auth'
import { hasUnsavedInput, useDiscardQuestion } from '@/components/form/unsaved-changes'

/** Signs out, after asking when a form on screen holds unsaved input. */
export function useSignOut() {
  const { mutate: logout } = useLogout()
  const mayDiscard = useDiscardQuestion()
  return async () => {
    if (!hasUnsavedInput() || (await mayDiscard())) logout()
  }
}

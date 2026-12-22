import { useLogout } from '@/app/auth'
import { useMayDiscardPage } from '@/components/form/unsaved-changes'

/** Signs out, after asking when a form on screen holds unsaved input. */
export function useSignOut() {
  const { mutate: logout } = useLogout()
  const mayDiscard = useMayDiscardPage()
  return async () => {
    if (await mayDiscard()) logout()
  }
}

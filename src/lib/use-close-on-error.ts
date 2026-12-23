import { useEffect } from 'react'
import { toast } from 'sonner'
import { isSignedOut } from '@/api/client'

/**
 * For a drawer opened by the address: when its record cannot be read, says why and closes. After the end of
 * the session it waits, because the record is read again once the user has signed in.
 */
export function useCloseOnError(error: Error | null, onClose: () => void) {
  useEffect(() => {
    if (!error || isSignedOut(error)) return
    // A refused deletion may have said so a moment ago, before everything was read again.
    const isSaid = toast.getToasts().some((shown) => 'title' in shown && shown.title === error.message)
    if (!isSaid) toast.error(error.message)
    onClose()
  }, [error, onClose])
}

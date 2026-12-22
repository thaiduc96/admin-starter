import { useEffect } from 'react'
import { toast } from 'sonner'

/**
 * For a drawer opened by the address: when its record cannot be read, says why and closes. `onClose` must
 * replace the address, or the back button returns to the missing record and is thrown out again.
 */
export function useCloseOnError(error: Error | null, onClose: () => void) {
  useEffect(() => {
    if (!error) return
    toast.error(error.message)
    onClose()
  }, [error, onClose])
}

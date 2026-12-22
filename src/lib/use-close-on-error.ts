import { useEffect } from 'react'
import { toast } from 'sonner'

/** For a drawer opened by the address: when its record cannot be read, says why and closes. */
export function useCloseOnError(error: Error | null, onClose: () => void) {
  useEffect(() => {
    if (!error) return
    toast.error(error.message)
    onClose()
  }, [error, onClose])
}

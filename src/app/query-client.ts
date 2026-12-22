import { MutationCache, QueryCache, QueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { ApiError } from '@/api/client'
import { ME_KEY } from './auth-keys'

const MAX_RETRIES = 2

const isClientError = (error: Error) => error instanceof ApiError && error.status >= 400 && error.status < 500

/** The session ended: forget the account, and the layout sends the user to the login page. */
function endSessionOn(error: Error) {
  if (error instanceof ApiError && error.status === 401) queryClient.setQueryData(ME_KEY, null)
}

export const queryClient = new QueryClient({
  queryCache: new QueryCache({ onError: endSessionOn }),
  mutationCache: new MutationCache({
    onError(error, _variables, _onMutateResult, mutation) {
      endSessionOn(error)
      if (mutation.meta?.showsOwnError) return
      // A form shows these next to its fields.
      if (error instanceof ApiError && error.code === 'validation_failed') return
      toast.error(error.message)
    },
  }),
  defaultOptions: {
    queries: { staleTime: 15_000, retry: (count, error) => !isClientError(error) && count < MAX_RETRIES },
  },
})

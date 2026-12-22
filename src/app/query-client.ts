import { MutationCache, QueryCache, QueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { ApiError } from '@/api/client'
import { ME_KEY } from './auth-keys'

const MAX_RETRIES = 2

declare module '@tanstack/react-query' {
  interface Register {
    mutationMeta: {
      /** The caller shows every failure itself. */
      showsOwnError?: boolean
      /** The caller is a form: it puts the messages of a rejected input on its fields. */
      showsFieldErrors?: boolean
    }
  }
}

/** What a rejected input says when no form is there to show it field by field. */
const reasonOf = (error: Error) =>
  error instanceof ApiError ? (Object.values(error.fields).flat()[0] ?? error.message) : error.message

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
      const isRejectedInput = error instanceof ApiError && error.code === 'validation_failed'
      if (isRejectedInput && mutation.meta?.showsFieldErrors) return
      toast.error(reasonOf(error))
    },
  }),
  defaultOptions: {
    // 'always': without a connection a request fails and says so, instead of waiting in silence.
    queries: {
      staleTime: 15_000,
      retry: (count, error) => !isClientError(error) && count < MAX_RETRIES,
      networkMode: 'always',
      refetchOnReconnect: true,
    },
    mutations: { networkMode: 'always' },
  },
})

import { MutationCache, QueryCache, QueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { ApiError, isRefusal, isSignedOut, reasonOf } from '@/api/client'
import i18n from './i18n'
import { endSession } from './session'

const MAX_RETRIES = 2

declare module '@tanstack/react-query' {
  interface Register {
    mutationMeta: {
      /** The caller shows every failure itself. */
      showsOwnError?: boolean
      /** The caller is a form: it shows why it was refused, on its fields or above them. */
      showsFieldErrors?: boolean
    }
  }
}

const isClientError = (error: Error) => error instanceof ApiError && error.status >= 400 && error.status < 500

const isOutOfDate = (error: Error) =>
  error instanceof ApiError && (error.status === 404 || error.status === 409)

export const queryClient = new QueryClient({
  queryCache: new QueryCache({
    onError(error) {
      if (isSignedOut(error)) void endSession(queryClient)
    },
  }),
  mutationCache: new MutationCache({
    onError(error, _variables, _onMutateResult, mutation) {
      if (isSignedOut(error)) {
        // The sign-in dialog says what happened, unless the user has signed in again in the meantime.
        void endSession(queryClient).then((isOver) => {
          // Also with `showsOwnError`: a caller leaves a 401 to the dialog, which does not come here.
          if (!isOver) toast.error(i18n.t('auth.refusedLate'))
        })
        return
      }
      // The page showed something that is not true any more: a record that is gone or was changed.
      if (isOutOfDate(error)) void queryClient.invalidateQueries()
      if (mutation.meta?.showsOwnError) return
      if (isRefusal(error) && mutation.meta?.showsFieldErrors) return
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

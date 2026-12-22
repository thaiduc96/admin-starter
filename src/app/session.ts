import { queryOptions, type Query, type QueryClient } from '@tanstack/react-query'
import { api, isSignedOut, unwrap } from '@/api/client'
import type { Me } from '@/api/types'

export const ME_KEY = ['me'] as const

/**
 * The account of the session. It stays after the session has ended, because its page stays too, under the
 * sign-in dialog: what was typed there can still be saved.
 */
type SignedIn = Me & { hasEnded?: true }

const accountIn = (client: QueryClient) => client.getQueryData<SignedIn | null>(ME_KEY)
const ended = (me: Me): SignedIn => ({ ...me, hasEnded: true })

/** What the pages have read, which is everything but the account itself. */
const PAGE_DATA = { predicate: ({ queryKey }: Query) => queryKey[0] !== ME_KEY[0] }

/** The same account goes on where it was. Nothing of one account may show up for another. */
function welcome(client: QueryClient, me: Me) {
  const last = accountIn(client)
  if (last && last.id !== me.id) client.removeQueries(PAGE_DATA)
  // Cancelled first: a request sent before the sign-in would end the new session with its late refusal.
  else if (last?.hasEnded)
    void client.cancelQueries(PAGE_DATA).then(() => client.invalidateQueries(PAGE_DATA))
}

/** The signed-in account, or null for a guest. */
export const meQuery = queryOptions({
  queryKey: ME_KEY,
  staleTime: 60_000,
  queryFn: async ({ client }): Promise<SignedIn | null> => {
    try {
      const me = (await unwrap(api.GET('/auth/me'))).data
      // Another tab may have signed in, even as somebody else.
      welcome(client, me)
      return me
    } catch (error) {
      if (!isSignedOut(error)) throw error
      const last = accountIn(client)
      return last ? ended(last) : null
    }
  },
})

/** A question still under way was asked before this, so its late answer must not win. */
function setAccount(client: QueryClient, me: Me | null) {
  void client.cancelQueries({ queryKey: ME_KEY })
  client.setQueryData<SignedIn | null>(ME_KEY, me)
}

/** After signing in on this page. */
export function startSession(client: QueryClient, me: Me) {
  welcome(client, me)
  setAccount(client, me)
}

/** For any request the server refused as a guest's. However many there are, they make one dialog. */
export function endSession(client: QueryClient) {
  client.setQueryData<SignedIn | null>(ME_KEY, (me) => me && ended(me))
}

/** Lets go of the account: the layout then leaves for the login page. */
export function forgetAccount(client: QueryClient) {
  client.removeQueries(PAGE_DATA)
  setAccount(client, null)
}

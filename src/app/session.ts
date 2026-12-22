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
  queryFn: async ({ client, signal }): Promise<SignedIn | null> => {
    try {
      // Without the signal, an answer nobody waits for any more would still reach `welcome`.
      const me = (await unwrap(api.GET('/auth/me', { signal }))).data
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
function replaceAccount(client: QueryClient, me: Me | null) {
  void client.cancelQueries({ queryKey: ME_KEY })
  client.setQueryData<SignedIn | null>(ME_KEY, me)
}

/** The account as the server has just sent it, after signing in on this page or after a change to it. */
export function setAccount(client: QueryClient, me: Me) {
  welcome(client, me)
  replaceAccount(client, me)
}

/**
 * For any request the server refused as a guest's. It may have been sent before the last sign-in, so the
 * server says who is signed in now. While it cannot, the refusal counts. Tells whether the session is over.
 */
export async function endSession(client: QueryClient): Promise<boolean> {
  try {
    // Joins a question under way: a page that polls would otherwise start it over before a slow answer.
    await client.refetchQueries({ queryKey: ME_KEY }, { throwOnError: true, cancelRefetch: false })
  } catch {
    client.setQueryData<SignedIn | null>(ME_KEY, (me) => me && ended(me))
  }
  const me = accountIn(client)
  return !me || me.hasEnded === true
}

/** Lets go of the account: the layout then leaves for the login page. */
export function forgetAccount(client: QueryClient) {
  client.removeQueries(PAGE_DATA)
  replaceAccount(client, null)
}

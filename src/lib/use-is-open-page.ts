import { useMatch, useRouter } from '@tanstack/react-router'
import { useCallback } from 'react'

/**
 * Whether the page that uses it is still the open one. A field applies what was typed after a pause, and by
 * then the page may have been left: the filter would land on the next page, or bring this one back.
 */
export function useIsOpenPage() {
  const router = useRouter()
  const own = useMatch({ strict: false, select: ({ routeId }) => routeId })
  return useCallback(() => {
    const [, , route] = router.getMatchedRoutes(router.latestLocation.pathname)
    return route?.id === own
  }, [router, own])
}

import type { AppRouter } from './router'

/**
 * After a release the files that an open tab asks for are gone. Loading the page again gets the new ones.
 * Once for each file: when it is missing after that too, the error page says so.
 */
export function reloadAfterNewRelease(router: AppRouter) {
  window.addEventListener('vite:preloadError', ({ payload }) => {
    // Pointing at a link already loads its page. Wait for the click: a form may be open.
    if (router.state.status !== 'pending') return
    const key = `reloaded:${payload.message}`
    if (sessionStorage.getItem(key)) return
    sessionStorage.setItem(key, '1')
    window.location.reload()
  })
}

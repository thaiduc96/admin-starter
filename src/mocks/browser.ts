import { setupWorker } from 'msw/browser'
import { handlers } from './handlers'

export function startMockApi() {
  return setupWorker(...handlers).start({
    onUnhandledFrame: 'bypass',
    quiet: true,
    serviceWorker: { url: `${import.meta.env.BASE_URL}mockServiceWorker.js` },
  })
}

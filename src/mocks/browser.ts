import { setupWorker } from 'msw/browser'
import { config } from '@/app/config'
import { handlers } from './handlers'

export function startMockApi() {
  return setupWorker(...handlers).start({
    onUnhandledFrame: 'bypass',
    quiet: true,
    serviceWorker: { url: `${config.basePath}/mockServiceWorker.js` },
  })
}

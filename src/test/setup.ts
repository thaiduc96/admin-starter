import { Blob as NodeBlob, File as NodeFile } from 'node:buffer'
import '@testing-library/jest-dom/vitest'
import { cleanup, configure } from '@testing-library/react'
import { toast } from 'sonner'
import { afterAll, afterEach, beforeAll, vi } from 'vitest'
import i18n from '@/app/i18n'
import { queryClient } from '@/app/query-client'
import { resetDatabase } from '@/mocks/db'
import { server } from '@/mocks/server'

// The first visit to a page also compiles it.
configure({ asyncUtilTimeout: 8000 })

/** Set to run contract/conformance.test.ts against a real backend. */
const usesRealBackend = Boolean(process.env.API_URL)

// Requests are sent by Node, which cannot read the files and forms of jsdom, so a test uses Node's own.
// Stubbed, not assigned: an assignment would change the window of jsdom too, and Vitest looks there.
vi.stubGlobal('FormData', (await new Response(new URLSearchParams()).formData()).constructor)
vi.stubGlobal('Blob', NodeBlob)
vi.stubGlobal('File', NodeFile)

// Browser features jsdom lacks and Radix or Recharts call.
Element.prototype.scrollIntoView = vi.fn()
Element.prototype.hasPointerCapture = () => false
Element.prototype.setPointerCapture = vi.fn()
Element.prototype.releasePointerCapture = vi.fn()
window.scrollTo = vi.fn()
window.matchMedia = (query) =>
  Object.assign(new EventTarget(), {
    matches: false,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
  })
globalThis.ResizeObserver = class {
  observe() {}
  unobserve() {}
  disconnect() {}
}

if (!usesRealBackend) {
  beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
  afterEach(() => {
    server.resetHandlers()
    server.events.removeAllListeners()
  })
  afterAll(() => server.close())
}

afterEach(async () => {
  // Toasts are kept outside React, and would show again in the next test.
  toast.dismiss()
  cleanup()
  vi.restoreAllMocks()
  queryClient.clear()
  // Messages live outside the page, so the next one would show them again.
  toast.dismiss()
  localStorage.clear()
  document.documentElement.removeAttribute('style')
  await i18n.changeLanguage('vi')
})
afterEach((context) => {
  // The conformance suite is one session from login to logout; every other file starts fresh.
  if (!context.task.file.name.startsWith('contract/')) resetDatabase()
})

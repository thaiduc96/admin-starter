import '@/app/zod'
import '@/styles/app.css'
import '@/app/i18n'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from '@/app/app'
import { reloadAfterNewRelease } from '@/app/new-release'
import { createAppRouter } from '@/app/router'

async function start() {
  // Spelled out, so a build without the mock leaves its code out.
  if (import.meta.env.VITE_API_MOCK === 'true') {
    const { startMockApi } = await import('@/mocks/browser')
    await startMockApi()
  }
  const root = document.getElementById('root')
  if (!root) throw new Error('index.html has no #root')
  const router = createAppRouter()
  reloadAfterNewRelease(router)
  createRoot(root).render(
    <StrictMode>
      <App router={router} />
    </StrictMode>,
  )
}

void start()

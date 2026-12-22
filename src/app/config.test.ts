import { afterEach, describe, expect, it, vi } from 'vitest'

async function configOf(basePath: string, apiUrl: string) {
  document.head.innerHTML = `<meta name="base-path" content="${basePath}">`
  vi.stubEnv('VITE_API_URL', apiUrl)
  vi.resetModules()
  return (await import('./config')).config
}

afterEach(() => {
  document.head.innerHTML = ''
  vi.unstubAllEnvs()
})

describe('the address of the app', () => {
  it.each([
    { served: '/quan-tri/', api: '/api/v1', basePath: '/quan-tri', apiUrl: '/api/v1' },
    { served: '/quan-tri', api: 'api/v1', basePath: '/quan-tri', apiUrl: '/quan-tri/api/v1' },
    { served: '/', api: 'api/v1/', basePath: '', apiUrl: '/api/v1' },
    { served: '', api: 'https://api.example.test/v1', basePath: '', apiUrl: 'https://api.example.test/v1' },
  ])('is "$basePath" when index.html says "$served", with the API at $apiUrl', async (row) => {
    const { basePath, apiUrl } = await configOf(row.served, row.api)
    expect({ basePath, apiUrl }).toEqual({ basePath: row.basePath, apiUrl: row.apiUrl })
  })
})

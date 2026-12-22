import { rm } from 'node:fs/promises'
import path from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { loadEnv, type Plugin } from 'vite'
import { defineConfig } from 'vitest/config'

/** The mock API's service worker sits in public/ for development; a real build must not ship it. */
function withoutMockWorker(): Plugin {
  let builtFolder = ''
  return {
    name: 'without-mock-worker',
    apply: 'build',
    configResolved: ({ root, build }) => {
      builtFolder = path.resolve(root, build.outDir)
    },
    closeBundle: () => rm(path.join(builtFolder, 'mockServiceWorker.js'), { force: true }),
  }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, import.meta.dirname, '')
  const basePath = env.VITE_BASE_PATH || '/'
  const backend = env.API_PROXY_TARGET && { target: env.API_PROXY_TARGET }

  return {
    // Where the built files are. The address of the app is <meta name="base-path"> in index.html, so a
    // backend may keep the files in one folder and serve the app at another: see docs/laravel.md.
    base: basePath,
    plugins: [react(), tailwindcss(), env.VITE_API_MOCK !== 'true' && withoutMockWorker()],
    resolve: { alias: { '@': path.resolve(import.meta.dirname, 'src') } },
    build: {
      rolldownOptions: {
        output: {
          // Libraries change less often than the app, so a browser keeps them across releases.
          codeSplitting: {
            groups: [
              { name: 'react', test: /node_modules\/(react|react-dom|scheduler)\//, priority: 3 },
              { name: 'forms', test: /node_modules\/(zod|react-hook-form|@hookform)\//, priority: 2 },
              { name: 'routing', test: /node_modules\/@tanstack\//, priority: 1 },
            ],
          },
        },
      },
    },
    server: {
      // Same origin as the app in development, so the session cookie works without CORS.
      // The API is at the root of the host or below the folder of the app, as VITE_API_URL says.
      proxy: backend ? { '/api': backend, [`${basePath}api`]: backend } : undefined,
    },
    test: {
      environment: 'jsdom',
      setupFiles: ['./src/test/setup.ts'],
      css: false,
      include: ['src/**/*.test.{ts,tsx}', 'contract/**/*.test.ts'],
      maxWorkers: 4,
      testTimeout: 15_000,
    },
  }
})

/** The address of the app. Not Vite's `base`, which is where the built files are. */
const servedFrom = document.querySelector<HTMLMetaElement>('meta[name="base-path"]')?.content
const basePath = (servedFrom ?? import.meta.env.VITE_BASE_PATH).replace(/\/+$/, '')

const apiUrl = import.meta.env.VITE_API_URL.replace(/\/+$/, '')
const isBelowApp = !/^(\/|https?:)/.test(apiUrl)

export const config = {
  appName: import.meta.env.VITE_APP_NAME,
  /** Without a trailing slash; empty when the app sits at the root of its host. */
  basePath,
  apiUrl: isBelowApp ? `${basePath}/${apiUrl}` : apiUrl,
  /** The main colour until a user picks another one. */
  accentColor: import.meta.env.VITE_ACCENT_COLOR.toLowerCase(),
  isApiMocked: import.meta.env.VITE_API_MOCK === 'true',
} as const

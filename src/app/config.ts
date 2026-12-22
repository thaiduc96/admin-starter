const basePath = import.meta.env.VITE_BASE_PATH.replace(/\/+$/, '')

export const config = {
  appName: import.meta.env.VITE_APP_NAME,
  /** Without a trailing slash; empty when the app sits at the root of its host. */
  basePath,
  apiUrl: import.meta.env.VITE_API_URL.replace(/\/+$/, ''),
  /** The main colour until a user picks another one. */
  accentColor: import.meta.env.VITE_ACCENT_COLOR.toLowerCase(),
  isApiMocked: import.meta.env.VITE_API_MOCK === 'true',
} as const

import createClient, { type Middleware } from 'openapi-fetch'
import { config } from '@/app/config'
import i18n from '@/app/i18n'
import { toFormData } from './form-data'
import type { paths } from './schema'
import type { ApiErrorBody } from './types'

type ErrorCode = ApiErrorBody['error']['code']

/** Every failed request, whatever the backend, reaches the app as one of these. */
export class ApiError extends Error {
  readonly status: number
  readonly code: ErrorCode | 'network'
  readonly fields: Record<string, string[]>

  constructor(
    status: number,
    code: ErrorCode | 'network',
    message: string,
    fields: Record<string, string[]> = {},
  ) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.fields = fields
  }
}

/** What a failure says where no form shows it field by field: the first message of a rejected input. */
export const reasonOf = (error: Error) =>
  error instanceof ApiError ? (Object.values(error.fields).flat()[0] ?? error.message) : error.message

/** The server understood the request and refused what it asks: a wrong value, or a rule of the application. */
export const isRefusal = (error: unknown): error is ApiError =>
  error instanceof ApiError && (error.code === 'validation_failed' || error.code === 'conflict')

/** The request came from a guest: nobody has signed in, or the session has ended. */
export const isSignedOut = (error: unknown) => error instanceof ApiError && error.status === 401

function isErrorBody(body: unknown): body is ApiErrorBody {
  return typeof body === 'object' && body !== null && 'error' in body
}

const conventions: Middleware = {
  onRequest({ request }) {
    request.headers.set('Accept', 'application/json')
    request.headers.set('Accept-Language', i18n.language)
    // Another site cannot send a custom header without a CORS preflight, so the backend refuses a
    // write without it. That is the CSRF protection, next to the SameSite cookie.
    request.headers.set('X-Requested-With', 'XMLHttpRequest')
    return request
  },
  async onResponse({ response }) {
    if (response.ok) return
    // A proxy in front of the backend may answer with an HTML page.
    const body: unknown = await response.json().catch(() => null)
    if (isErrorBody(body)) {
      throw new ApiError(response.status, body.error.code, body.error.message, body.error.fields)
    }
    throw new ApiError(response.status, 'server_error', i18n.t('errors.server'))
  },
  onError() {
    return new ApiError(0, 'network', i18n.t('errors.network'))
  },
}

export const api = createClient<paths>({
  baseUrl: new URL(config.apiUrl, window.location.origin).href,
  credentials: 'include',
  // Looked up on each call, so the mock server of the tests can replace it.
  fetch: (request) => globalThis.fetch(request),
})
api.use(conventions)

/** The body of a successful response; a failed one has already thrown an ApiError. */
export async function unwrap<T>(request: Promise<{ data?: T }>): Promise<T> {
  const { data } = await request
  return data as T
}

/**
 * A body with a file in it, which openapi-fetch would otherwise send as JSON. The contract writes a file
 * as text, so the types of the two sides cannot meet here.
 */
export const multipart = (values: object) => ({
  body: values as never,
  bodySerializer: () => toFormData(values),
})

/** Address of an endpoint the browser opens itself: a download or a sign-in redirect. */
export function apiHref(path: string, query: Record<string, string> = {}): string {
  const search = new URLSearchParams(query).toString()
  return `${config.apiUrl}${path}${search && `?${search}`}`
}

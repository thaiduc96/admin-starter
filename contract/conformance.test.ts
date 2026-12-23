import { readFileSync } from 'node:fs'
import path from 'node:path'
import { Ajv2020 } from 'ajv/dist/2020'
import addFormats from 'ajv-formats'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { parse } from 'yaml'
import type {
  Activity,
  Me,
  Product,
  ProductInput,
  ProductReport,
  Role,
  Transfer,
  User,
  UserInput,
} from '@/api/types'

/**
 * Checks a backend against contract/openapi.yaml and the rules of docs/backend-guide.md.
 *
 *   npm test                     the mock API of the app
 *   API_URL=http://127.0.0.1:8000/api/v1 API_EMAIL=... API_PASSWORD=... npm run test:contract
 *
 * It creates and deletes records, so point it at a test database only. The account needs every permission.
 */
const API_URL = process.env.API_URL?.replace(/\/$/, '') ?? `${window.location.origin}/api/v1`
const EMAIL = process.env.API_EMAIL ?? 'admin@example.test'
const PASSWORD = process.env.API_PASSWORD ?? 'password'
const TRANSFER_TIMEOUT_MS = 60_000
const POLL_MS = 100

const run = Date.now().toString(36)
const PNG = Uint8Array.from(
  atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='),
  (char) => char.charCodeAt(0),
)

interface Contract {
  paths: Record<string, Record<string, { responses: Record<string, { $ref?: string }> }>>
}
const contract = parse(readFileSync(path.resolve('contract/openapi.yaml'), 'utf8')) as Contract
const ajv = new Ajv2020({ strict: false, allErrors: true })
addFormats.default(ajv)
ajv.addSchema(contract, 'contract')

type Method = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
interface Options {
  /** The path as the contract writes it, when it holds an id. */
  template?: string
  body?: unknown
  headers?: Record<string, string>
}

const cookies = new Map<string, string>()

/** What was asked for while signed in, to find the operations no test calls. */
const called = new Set<string>()
/** Where it leads depends on how the backend is set up, and it answers with a redirect. */
const NOT_CHECKED = ['GET /auth/microsoft/redirect']

function rememberCookies(response: Response) {
  for (const cookie of response.headers.getSetCookie()) {
    const [pair = ''] = cookie.split(';')
    const at = pair.indexOf('=')
    cookies.set(pair.slice(0, at), pair.slice(at + 1))
  }
}

const pointer = (text: string) => encodeURIComponent(text.replaceAll('~', '~0').replaceAll('/', '~1'))

function schemaFor(template: string, method: Method, status: number) {
  const operation = `contract#/paths/${pointer(template)}/${method.toLowerCase()}`
  if (status >= 400) return ajv.compile({ $ref: 'contract#/components/schemas/Error' })
  const declared = contract.paths[template]?.[method.toLowerCase()]?.responses[status]
  expect(declared, `${method} ${template} may not answer ${status}`).toBeDefined()
  const base = declared?.$ref ? `contract${declared.$ref}` : `${operation}/responses/${status}`
  return ajv.compile({ $ref: `${base}/content/${pointer('application/json')}/schema` })
}

/** Sends a request, checks the status and that the body is what the contract says, and returns the body. */
async function call<T>(
  method: Method,
  url: string,
  status: number,
  { template, body, headers }: Options = {},
): Promise<T> {
  const isForm = body instanceof FormData
  const response = await fetch(`${API_URL}${url}`, {
    method,
    redirect: 'manual',
    headers: {
      Accept: 'application/json',
      'X-Requested-With': 'XMLHttpRequest',
      ...(cookies.size > 0 && { Cookie: [...cookies].map(([name, value]) => `${name}=${value}`).join('; ') }),
      // The type of a form also names its boundary, which only fetch knows.
      ...(body !== undefined && !isForm && { 'Content-Type': 'application/json' }),
      ...headers,
    },
    body: isForm || body === undefined ? body : JSON.stringify(body),
  })
  rememberCookies(response)
  const operation = template ?? url.replace(/\?.*/, '')
  if (status !== 401) called.add(`${method} ${operation}`)
  const text = await response.text()
  expect(response.status, `${method} ${url}: ${text.slice(0, 500)}`).toBe(status)
  if (status === 204) {
    expect(text).toBe('')
    return undefined as T
  }
  const data = JSON.parse(text) as T
  const validate = schemaFor(operation, method, status)
  expect(validate(data), `${method} ${url}: ${ajv.errorsText(validate.errors)}`).toBe(true)
  return data
}

/** Asks for a file, checks that the browser would save it, and returns its text. */
async function download(url: string, template = url.replace(/\?.*/, '')) {
  const response = await fetch(`${API_URL}${url}`, {
    headers: { Cookie: [...cookies].map(([name, value]) => `${name}=${value}`).join('; ') },
  })
  called.add(`GET ${template}`)
  expect(response.status, `GET ${url}`).toBe(200)
  expect(response.headers.get('Content-Disposition')).toMatch(/^attachment/)
  const content = await response.arrayBuffer()
  expect(content.byteLength).toBeGreaterThan(0)
  return content
}

/** The minute of a moment as the clock in Vietnam reads, the way the API filters by it. */
const minuteOf = (time: number) =>
  new Date(time).toLocaleString('sv', { timeZone: 'Asia/Ho_Chi_Minh' }).slice(0, 16).replace(' ', 'T')

const login = (email = EMAIL, password = PASSWORD) =>
  call<{ data: Me }>('POST', '/auth/login', 200, { body: { email, password, remember: false } })

const product = (values: Partial<ProductInput> = {}): ProductInput => ({
  sku: `CT-${run}`,
  name: `Contract ${run}`,
  category: 'cable',
  status: 'draft',
  price: 1000,
  stock: 5,
  description: null,
  image_id: null,
  ...values,
})

const account = (values: Partial<UserInput> = {}): UserInput => ({
  name: `User ${run}`,
  email: `${run}@example.test`,
  status: 'active',
  role_ids: [],
  password: null,
  ...values,
})

function upload(content: string | Uint8Array<ArrayBuffer>, name: string, type: string) {
  const form = new FormData()
  form.set('file', new File([content], name, { type }))
  return form
}

describe('a guest', () => {
  it('reads the sign-in methods', () => call('GET', '/auth/config', 200))
  it('is refused everything else', async () => {
    for (const url of [
      '/auth/me',
      '/dashboard',
      '/products',
      '/transfers',
      '/users',
      '/roles',
      '/activity',
      '/notifications',
    ]) {
      const { error } = await call<{ error: { code: string } }>('GET', url, 401)
      expect(error.code).toBe('unauthenticated')
    }
  })
  it('gets the reason of a refused sign-in on the email field', async () => {
    const { error } = await call<{ error: { fields: Record<string, string[]> } }>(
      'POST',
      '/auth/login',
      422,
      { body: { email: EMAIL, password: `${PASSWORD}-wrong`, remember: false } },
    )
    expect(error.fields.email).toHaveLength(1)
  })
})

describe('a signed-in administrator', () => {
  let me: Me
  beforeAll(async () => {
    me = (await login()).data
  })
  afterAll(() => call('POST', '/auth/logout', 204))

  it('has the account of the login answer', async () => {
    expect((await call<{ data: Me }>('GET', '/auth/me', 200)).data).toEqual(me)
  })

  it('cannot write without the X-Requested-With header', async () => {
    const response = await fetch(`${API_URL}/notifications/read-all`, {
      method: 'POST',
      headers: { Cookie: [...cookies].map(([name, value]) => `${name}=${value}`).join('; ') },
    })
    expect(response.status).toBe(403)
  })

  it.each(['/products', '/transfers', '/users', '/activity'])('pages %s', async (url) => {
    const first = await call<{
      data: { id: string }[]
      meta: { page: number; per_page: number; total: number }
    }>('GET', `${url}?per_page=1`, 200)
    expect(first.data.length).toBeLessThanOrEqual(1)
    expect(first.meta).toMatchObject({ page: 1, per_page: 1 })
    const beyond = await call<{ data: unknown[] }>(
      'GET',
      `${url}?page=${first.meta.total + 1}&per_page=1`,
      200,
    )
    expect(beyond.data).toEqual([])
  })

  it('reads 30 days of figures', async () => {
    const figures = await call<{ products_by_day: { date: string }[] }>('GET', '/dashboard', 200)
    const days = figures.products_by_day.map(({ date }) => date)
    expect(days).toHaveLength(30)
    expect(days).toEqual(days.toSorted())
  })

  it('keeps the colour it picked, and refuses one that is not a colour', async () => {
    const pick = async (accent_color: string | null) =>
      (await call<{ data: Me }>('PATCH', '/auth/me', 200, { body: { accent_color } })).data
    expect(await pick('#0f766e')).toEqual({ ...me, accent_color: '#0f766e' })
    await call('PATCH', '/auth/me', 422, { body: { accent_color: 'red' } })
    expect(await pick(me.accent_color)).toEqual(me)
  })

  it('does not change the password without the current one', async () => {
    const { error } = await call<{ error: { fields: object } }>('PUT', '/auth/password', 422, {
      body: { current_password: `${PASSWORD}-wrong`, password: `${PASSWORD}-new` },
    })
    expect(error.fields).toHaveProperty('current_password')
  })

  it('adds up the product report', async () => {
    const report = await call<ProductReport>('GET', '/reports/products?group_by=status', 200)
    const sum = report.rows.reduce((total, row) => total + row.products, 0)
    expect(report.totals.products).toBe(sum)
    await call('GET', '/reports/products?group_by=no_such_group', 422)
  })

  it('creates, finds, sorts, changes and deletes a product', async () => {
    const template = '/products/{id}'
    const { data: created } = await call<{ data: Product }>('POST', '/products', 201, { body: product() })
    const { data: other } = await call<{ data: Product }>('POST', '/products', 201, {
      body: product({ sku: `CT-${run}-2`, price: 2000, stock: 0 }),
    })
    const url = `/products/${created.id}`

    const taken = await call<{ error: { fields: object } }>('POST', '/products', 422, { body: product() })
    expect(taken.error.fields).toHaveProperty('sku')

    const found = await call<{ data: Product[] }>('GET', `/products?q=${run}&sort=-price`, 200)
    expect(found.data.map(({ id }) => id)).toEqual([other.id, created.id])
    const active = await call<{ data: Product[] }>('GET', `/products?q=${run}&status=active`, 200)
    expect(active.data).toEqual([])
    const outOfStock = await call<{ data: Product[] }>('GET', `/products?q=${run}&out_of_stock=true`, 200)
    expect(outOfStock.data.map(({ id }) => id)).toEqual([other.id])
    await call('GET', '/products?sort=no_such_field', 200)

    const { data: changed } = await call<{ data: Product }>('PUT', url, 200, {
      template,
      body: product({ price: 1500 }),
    })
    expect(changed).toMatchObject({ id: created.id, price: 1500, created_at: created.created_at })
    expect((await call<{ data: Product }>('GET', url, 200, { template })).data).toEqual(changed)

    await call('DELETE', url, 204, { template })
    await call('GET', url, 404, { template })
    const removed = await call<{ deleted: number }>('POST', '/products/bulk-delete', 200, {
      body: { ids: [other.id, created.id] },
    })
    expect(removed.deleted).toBe(1)
  })

  it('narrows a list to one record, a part of a text, a day or a minute', async () => {
    const body = product({ sku: `CT-${run}-only`, description: `Note ${run}` })
    const { data: created } = await call<{ data: Product }>('POST', '/products', 201, { body })
    const found = async (filters: Record<string, string>) => {
      const query = new URLSearchParams({ q: run, ...filters })
      return (await call<{ data: Product[] }>('GET', `/products?${query}`, 200)).data.map(({ id }) => id)
    }
    expect(await found({ id: created.id })).toEqual([created.id])
    expect(await found({ id: 'no-such-id' })).toEqual([])
    expect(await found({ sku: `${run}-only` })).toEqual([created.id])
    expect(await found({ description: `note ${run}` })).toEqual([created.id])
    expect(await found({ description: `${run} note` })).toEqual([])

    const time = Date.parse(created.created_at)
    const [before, minute, after] = [time - 60_000, time, time + 60_000].map(minuteOf) as [
      string,
      string,
      string,
    ]
    const day = minute.slice(0, 10)
    expect(await found({ created_from: day, created_to: day })).toEqual([created.id])
    expect(await found({ created_from: minute, created_to: minute })).toEqual([created.id])
    expect(await found({ created_from: after })).toEqual([])
    expect(await found({ created_to: before })).toEqual([])
    await call('DELETE', `/products/${created.id}`, 204, { template: '/products/{id}' })
  })

  it('lists what one account did', async () => {
    const { data } = await call<{ data: Activity[] }>('GET', `/activity?user_id=${me.id}`, 200)
    expect(new Set(data.map(({ user }) => user?.id))).toEqual(new Set([me.id]))
    const template = '/activity/{id}'
    const one = await call<{ data: Activity }>('GET', `/activity/${data[0]?.id}`, 200, { template })
    expect(one.data).toEqual(data[0])
    const only = await call<{ data: Activity[] }>('GET', `/activity?id=${data[0]?.id}`, 200)
    expect(only.data).toEqual([data[0]])
  })

  it('names every wrong field of a product', async () => {
    const { error } = await call<{ error: { fields: object } }>('POST', '/products', 422, {
      body: product({ sku: '', name: '', price: -1 }),
    })
    expect(Object.keys(error.fields).toSorted()).toEqual(['name', 'price', 'sku'])
  })

  it('stores an image and refuses another file', async () => {
    await call('POST', '/files', 201, { body: upload(PNG, 'dot.png', 'image/png') })
    await call('POST', '/files', 422, { body: upload('text', 'note.txt', 'text/plain') })
  })

  it(
    'exports in the background and hands over the file',
    { timeout: TRANSFER_TIMEOUT_MS + 5000 },
    async () => {
      const { data: started } = await call<{ data: Transfer }>('POST', '/products/export', 202, { body: {} })
      const finished = async () => {
        const { data } = await call<{ data: Transfer[] }>(
          'GET',
          '/transfers?type=export&sort=-created_at',
          200,
        )
        return data.find(({ id }) => id === started.id)?.status
      }
      await expect.poll(finished, { timeout: TRANSFER_TIMEOUT_MS, interval: POLL_MS }).toBe('completed')

      await download(`/transfers/${started.id}/download`, '/transfers/{id}/download')
    },
  )

  it.each(['/users/export', '/activity/export'])('hands over the file of %s at once', async (url) => {
    const ids = (count: number) => Array.from({ length: count }, (_, index) => `ids[]=${index + 1}`).join('&')
    const nothing = await download(`${url}?id=no-such-id`)
    // The account at work, or its sign-in, is in there, so the file has at least one row more.
    expect((await download(`${url}?sort=-created_at`)).byteLength).toBeGreaterThan(nothing.byteLength)
    await download(`${url}?${ids(100)}`)
    const { error } = await call<{ error: { fields: object } }>('GET', `${url}?${ids(101)}`, 422)
    expect(Object.keys(error.fields)).toHaveLength(1)
  })

  it('exports products by id, but not an empty choice of them', async () => {
    const body = product({ sku: `CT-${run}-3` })
    const { data: chosen } = await call<{ data: Product }>('POST', '/products', 201, { body })
    await call('POST', '/products/export', 202, { body: { ids: [chosen.id] } })
    await call('POST', '/products/export', 422, { body: { ids: [] } })
    await call('DELETE', `/products/${chosen.id}`, 204, { template: '/products/{id}' })
  })

  it('accepts a spreadsheet to import and refuses another file', async () => {
    await call('POST', '/products/import', 202, {
      body: upload('sku,name,category,status,price,stock\n', 'products.csv', 'text/csv'),
    })
    const { error } = await call<{ error: { fields: object } }>('POST', '/products/import', 422, {
      body: upload('text', 'note.txt', 'text/plain'),
    })
    expect(error.fields).toHaveProperty('file')
  })

  it('manages roles and users, and protects the ones in use', async () => {
    const roleBody = { name: `Role ${run}`, description: null, permissions: ['products.view'] }
    const { data: role } = await call<{ data: Role }>('POST', '/roles', 201, { body: roleBody })
    const userBody = account({ role_ids: [role.id] })
    const { data: user } = await call<{ data: User }>('POST', '/users', 201, { body: userBody })
    expect(user.roles).toEqual([{ id: role.id, name: role.name }])
    const stored = await call<{ data: User }>('GET', `/users/${user.id}`, 200, { template: '/users/{id}' })
    expect(stored.data).toEqual(user)
    const taken = await call<{ error: { fields: object } }>('POST', '/users', 422, { body: userBody })
    expect(taken.error.fields).toHaveProperty('email')

    const roleUrl = { template: '/roles/{id}' }
    await call('DELETE', `/roles/${role.id}`, 409, roleUrl)
    await call('PUT', `/users/${user.id}`, 200, {
      template: '/users/{id}',
      body: { ...userBody, status: 'locked' },
    })
    await call('DELETE', `/users/${user.id}`, 204, { template: '/users/{id}' })
    await call('PUT', `/roles/${role.id}`, 200, { ...roleUrl, body: { ...roleBody, permissions: [] } })
    await call('DELETE', `/roles/${role.id}`, 204, roleUrl)
  })

  /** The change is in another table where there is one: a version made of the record's own row misses it. */
  it.each<[string, object, (roleId: string) => object]>([
    ['/products', product({ sku: `CT-${run}-seen` }), () => ({ stock: 7 })],
    ['/users', account({ email: `${run}-seen@example.test` }), (roleId) => ({ role_ids: [roleId] })],
    [
      '/roles',
      { name: `Role ${run} seen`, description: null, permissions: ['products.view'] },
      () => ({ permissions: ['products.view', 'products.create'] }),
    ],
  ])('refuses an edit in %s once the record has changed', async (area, body, change) => {
    interface Saved {
      data: { id: string; version: string }
    }
    const { data: roles } = await call<{ data: Role[] }>('GET', '/roles', 200)
    const changed = { ...body, ...change(roles[0]?.id ?? '') }
    const { data: created } = await call<Saved>('POST', area, 201, { body: { ...body, version: 'ignored' } })
    const at = { template: `${area}/{id}` }
    const update = (values: object, version: string, status: number) =>
      call<Saved>('PUT', `${area}/${created.id}`, status, { ...at, body: { ...values, version } })

    await update(changed, 'another', 409)
    const { data: first } = await update(changed, created.version, 200)
    expect(first.version).not.toBe(created.version)
    await update(body, created.version, 409)
    // Saving the same once more changes nothing a form can edit.
    const { data: second } = await update(changed, first.version, 200)
    expect(second.version).toBe(first.version)
    await call('DELETE', `${area}/${created.id}`, 204, at)
  })

  it('gives and takes only permissions it has itself', async () => {
    const roleUrl = { template: '/roles/{id}' }
    const createRole = async (name: string, permissions: string[]) =>
      (
        await call<{ data: Role }>('POST', '/roles', 201, {
          body: { name: `Role ${run} ${name}`, description: null, permissions },
        })
      ).data
    const own = await createRole('own', ['roles.view', 'roles.manage', 'users.view', 'users.manage'])
    const stronger = await createRole('stronger', ['roles.view', 'products.view'])
    const password = `Contract-${run}`
    const body = account({ email: `${run}-limited@example.test`, role_ids: [own.id], password })
    const { data: limited } = await call<{ data: User }>('POST', '/users', 201, { body })
    const strongBody = account({ email: `${run}-strong@example.test`, role_ids: [stronger.id] })
    const { data: strong } = await call<{ data: User }>('POST', '/users', 201, { body: strongBody })

    await login(body.email, password)
    const changeRole = (permissions: string[], status: number) =>
      call('PUT', `/roles/${stronger.id}`, status, {
        ...roleUrl,
        body: { name: stronger.name, description: null, permissions },
      })
    await changeRole(['roles.view'], 409)
    await changeRole(['roles.view', 'products.view', 'products.delete'], 409)
    await changeRole(['roles.view', 'products.view', 'users.view'], 200)
    const userUrl = { template: '/users/{id}' }
    await call('PUT', `/users/${strong.id}`, 409, { ...userUrl, body: { ...strongBody, password } })
    await call('DELETE', `/users/${strong.id}`, 409, userUrl)
    const raised = { ...body, role_ids: [own.id, stronger.id] }
    await call('PUT', `/users/${limited.id}`, 409, { ...userUrl, body: raised })

    await login()
    for (const { id } of [limited, strong]) await call('DELETE', `/users/${id}`, 204, userUrl)
    for (const { id } of [own, stronger]) await call('DELETE', `/roles/${id}`, 204, roleUrl)
  })

  it('cannot change a system role, nor lock or delete itself', async () => {
    const { data: roles } = await call<{ data: Role[] }>('GET', '/roles', 200)
    const system = roles.find((role) => role.is_system)
    expect(system).toBeDefined()
    await call('DELETE', `/roles/${system?.id}`, 409, { template: '/roles/{id}' })
    await call('DELETE', `/users/${me.id}`, 409, { template: '/users/{id}' })
    const body = { name: me.name, email: me.email, status: 'locked', role_ids: [system?.id], password: null }
    await call('PUT', `/users/${me.id}`, 409, { template: '/users/{id}', body })
  })

  it('reads its notifications', async () => {
    const { data } = await call<{ data: { id: string }[] }>('GET', '/notifications', 200)
    const template = '/notifications/{id}/read'
    for (const { id } of data.slice(0, 1)) await call('POST', `/notifications/${id}/read`, 204, { template })
    await call('POST', '/notifications/999999999/read', 404, { template })
    await call('POST', '/notifications/read-all', 204)
    expect((await call<{ unread: number }>('GET', '/notifications', 200)).unread).toBe(0)
  })
})

describe('after signing out', () => {
  it('is a guest again', () => call('GET', '/auth/me', 401))

  it('leaves no operation of the contract unchecked', () => {
    const operations = Object.entries(contract.paths).flatMap(([url, methods]) =>
      Object.keys(methods)
        .filter((name) => name !== 'parameters')
        .map((name) => `${name.toUpperCase()} ${url}`),
    )
    expect(operations.filter((name) => !called.has(name))).toEqual(NOT_CHECKED)
  })
})

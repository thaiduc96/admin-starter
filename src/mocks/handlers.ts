import { delay, http, HttpResponse, type DefaultBodyType, type StrictRequest } from 'msw'
import { config } from '@/app/config'
import type {
  Activity,
  ApiErrorBody,
  Permission,
  ProductInput,
  RoleInput,
  Transfer,
  User,
  UserInput,
} from '@/api/types'
import { toCsv } from '@/lib/csv'
import {
  ALL_PERMISSIONS,
  currentUser,
  db,
  logActivity,
  newId,
  permissionsOf,
  persist,
  PRODUCT_CATEGORIES,
  PRODUCT_STATUSES,
  toMe,
  toProduct,
  toProductFields,
  toRole,
  toUser,
  type MockProduct,
  type MockUser,
} from './db'

/** A working backend in the browser. It follows docs/backend-guide.md, so it doubles as a reference. */

const url = (path: string) => `${window.location.origin}${config.apiUrl}${path}`
const IDS_AT_ONCE = 100
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const LATENCY_MS = import.meta.env.MODE === 'test' ? 0 : 250
/** A period of the API is made of days and minutes in Vietnam. */
const VIETNAM_OFFSET = '+07:00'
const TRANSFER_MS = import.meta.env.MODE === 'test' ? 20 : 2500

type Fields = Record<string, string[]>
type Context = { request: StrictRequest<DefaultBodyType>; params: Record<string, string>; user: MockUser }

const vietnamese = {
  unauthenticated: 'Bạn cần đăng nhập.',
  forbidden: 'Bạn không có quyền làm việc này.',
  not_found: 'Không tìm thấy dữ liệu.',
  validation_failed: 'Dữ liệu chưa hợp lệ.',
  conflict: 'Không thực hiện được.',
  too_many_requests: 'Bạn thử quá nhiều lần.',
  server_error: 'Máy chủ gặp lỗi.',
}
const STATUS = {
  unauthenticated: 401,
  forbidden: 403,
  not_found: 404,
  conflict: 409,
  validation_failed: 422,
  too_many_requests: 429,
  server_error: 500,
}

function failure(code: ApiErrorBody['error']['code'], message = vietnamese[code], fields?: Fields) {
  return HttpResponse.json({ error: { code, message, ...(fields && { fields }) } }, { status: STATUS[code] })
}
const invalid = (fields: Fields) => failure('validation_failed', undefined, fields)
const hasErrors = (fields: Fields) => Object.keys(fields).length > 0
const noContent = () => new HttpResponse(null, { status: 204 })

/** Signs the caller in, checks the CSRF header and one of the permissions, then runs the endpoint. */
function guarded(permissions: Permission[], endpoint: (context: Context) => Response | Promise<Response>) {
  return async ({
    request,
    params,
  }: {
    request: StrictRequest<DefaultBodyType>
    params: Record<string, string | readonly string[] | undefined>
  }) => {
    await delay(LATENCY_MS)
    const user = currentUser()
    if (!user) return failure('unauthenticated')
    if (request.method !== 'GET' && !request.headers.has('X-Requested-With')) return failure('forbidden')
    if (permissions.length && !permissionsOf(user).some((name) => permissions.includes(name)))
      return failure('forbidden')
    const response = await endpoint({ request, params: params as Record<string, string>, user })
    if (request.method !== 'GET') persist()
    return response
  }
}

const fold = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/gi, 'd').toLowerCase()
const matches = (search: string | null, ...values: string[]) =>
  !search || values.some((value) => fold(value).includes(fold(search)))

/** The first and the last moment of a day ("2026-12-22"), or of a minute of it ("2026-12-22T08:30"). */
function endsOf(moment: string) {
  const [day, minute] = moment.split('T')
  return {
    first: Date.parse(`${day}T${minute ?? '00:00'}:00.000${VIETNAM_OFFSET}`),
    last: Date.parse(`${day}T${minute ?? '23:59'}:59.999${VIETNAM_OFFSET}`),
  }
}

function inPeriod(iso: string, query: URLSearchParams) {
  const from = query.get('created_from')
  const to = query.get('created_to')
  const time = Date.parse(iso)
  return (!from || time >= endsOf(from).first) && (!to || time <= endsOf(to).last)
}

function compare(a: unknown, b: unknown) {
  if (typeof a === 'number' && typeof b === 'number') return a - b
  return String(a ?? '').localeCompare(String(b ?? ''), 'vi')
}

function sorted<T extends object>(rows: T[], query: URLSearchParams, sortable: (keyof T & string)[]) {
  const sort = query.get('sort') ?? '-created_at'
  const field = sortable.find((name) => name === sort.replace(/^-/, ''))
  const direction = sort.startsWith('-') ? -1 : 1
  return field ? rows.toSorted((a, b) => direction * compare(a[field], b[field])) : rows
}

function pageOf<T extends object>(rows: T[], query: URLSearchParams, sortable: (keyof T & string)[]) {
  const page = Math.max(1, Number(query.get('page')) || 1)
  const per_page = Math.min(100, Math.max(1, Number(query.get('per_page')) || 20))
  return {
    data: sorted(rows, query, sortable).slice((page - 1) * per_page, page * per_page),
    meta: { page, per_page, total: rows.length },
  }
}

function paginate<T extends object>(rows: T[], query: URLSearchParams, sortable: (keyof T & string)[]) {
  return HttpResponse.json(pageOf(rows, query, sortable))
}

const queryOf = (request: Request) => new URL(request.url).searchParams

const csvFile = (name: string, rows: Parameters<typeof toCsv>[0]) =>
  new HttpResponse(toCsv(rows), {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename*=UTF-8''${encodeURIComponent(name)}`,
    },
  })

/** The rows of an export that is its own answer: the ones named by `ids[]`, or else what the filters match. */
function rowsToExport<T extends { id: string }>(all: T[], filtered: T[], query: URLSearchParams) {
  const ids = query.getAll('ids[]')
  if (ids.length > IDS_AT_ONCE) return undefined
  return ids.length > 0 ? all.filter(({ id }) => ids.includes(id)) : filtered
}

function filterProducts(query: URLSearchParams) {
  return db.products.filter(
    (product) =>
      matches(query.get('q'), product.sku, product.name) &&
      (!query.get('status') || product.status === query.get('status')) &&
      (!query.get('category') || product.category === query.get('category')) &&
      (query.get('out_of_stock') !== 'true' || product.stock === 0) &&
      matches(query.get('sku'), product.sku) &&
      matches(query.get('description'), product.description ?? '') &&
      (!query.get('id') || product.id === query.get('id')) &&
      inPeriod(product.created_at, query),
  )
}

const USER_ORDERS: (keyof User)[] = ['name', 'email', 'last_login_at', 'created_at']

const filterUsers = (query: URLSearchParams) =>
  db.users.filter(
    (user) =>
      matches(query.get('q'), user.name, user.email) &&
      (!query.get('role_id') || user.role_ids.includes(query.get('role_id')!)) &&
      (!query.get('status') || user.status === query.get('status')) &&
      matches(query.get('email'), user.email) &&
      (!query.get('id') || user.id === query.get('id')),
  )

const ACTIVITY_ORDERS: (keyof Activity)[] = ['created_at']

const filterActivity = (query: URLSearchParams) =>
  db.activity.filter(
    (entry) =>
      matches(query.get('q'), entry.subject_label, entry.user?.name ?? '') &&
      (!query.get('action') || entry.action === query.get('action')) &&
      (!query.get('user_id') || entry.user?.id === query.get('user_id')) &&
      matches(query.get('ip'), entry.ip ?? '') &&
      (!query.get('id') || entry.id === query.get('id')) &&
      inPeriod(entry.created_at, query),
  )

function validateProduct(input: ProductInput, id?: string): Fields {
  const fields: Fields = {}
  if (!input.sku?.trim()) fields.sku = ['Vui lòng nhập mã SKU.']
  else if (db.products.some((product) => product.id !== id && fold(product.sku) === fold(input.sku)))
    fields.sku = ['Mã SKU này đã có.']
  if (!input.name?.trim()) fields.name = ['Vui lòng nhập tên sản phẩm.']
  if (!PRODUCT_CATEGORIES.includes(input.category)) fields.category = ['Nhóm không hợp lệ.']
  if (!PRODUCT_STATUSES.includes(input.status)) fields.status = ['Trạng thái không hợp lệ.']
  if (!Number.isInteger(input.price) || input.price < 0) fields.price = ['Giá bán phải là số nguyên từ 0.']
  if (!Number.isInteger(input.stock) || input.stock < 0) fields.stock = ['Tồn kho phải là số nguyên từ 0.']
  return fields
}

function validateUser(input: UserInput, id?: string): Fields {
  const fields: Fields = {}
  if (!input.name?.trim()) fields.name = ['Vui lòng nhập họ tên.']
  if (!EMAIL.test(input.email ?? '')) fields.email = ['Email không đúng định dạng.']
  else if (db.users.some((user) => user.id !== id && user.email.toLowerCase() === input.email.toLowerCase()))
    fields.email = ['Email này đã có tài khoản.']
  if (input.password && input.password.length < 8) fields.password = ['Mật khẩu ít nhất 8 ký tự.']
  return fields
}

function validateRole(input: RoleInput, id?: string): Fields {
  const fields: Fields = {}
  if (!input.name?.trim()) fields.name = ['Vui lòng nhập tên vai trò.']
  else if (db.roles.some((role) => role.id !== id && fold(role.name) === fold(input.name)))
    fields.name = ['Tên vai trò này đã có.']
  if (!input.permissions?.every((name) => ALL_PERMISSIONS.includes(name)))
    fields.permissions = ['Có quyền không hợp lệ.']
  return fields
}

/** The answer to an edit of a record that changed after its form was opened, or nothing. */
function refusedStaleEdit(seen: string | undefined, record: { version: string }) {
  if (!seen || seen === record.version) return undefined
  return failure(
    'conflict',
    'Có người vừa thay đổi dữ liệu này sau khi bạn mở. Hãy đóng rồi mở lại để xem bản mới nhất trước khi sửa.',
  )
}

/** The answer when any of these permissions is one the actor does not have, or nothing. */
function refusedBeyond(actor: MockUser, permissions: Permission[], message: string) {
  const own = permissionsOf(actor)
  return permissions.every((name) => own.includes(name)) ? undefined : failure('conflict', message)
}

/** Nobody gives a permission they do not have, nor takes one away. */
const refusedRole = (actor: MockUser, before: Permission[], after: Permission[]) =>
  refusedBeyond(
    actor,
    ALL_PERMISSIONS.filter((name) => before.includes(name) !== after.includes(name)),
    'Bạn chỉ có thể thêm hoặc bỏ những quyền mà chính bạn đang có.',
  )

const refusedRolesOf = (actor: MockUser, before: string[], after: string[]) =>
  refusedBeyond(
    actor,
    permissionsOf({ role_ids: after.filter((id) => !before.includes(id)) }),
    'Bạn chỉ có thể gán những vai trò không có nhiều quyền hơn bạn.',
  )

const refusedAccount = (actor: MockUser, user: MockUser) =>
  refusedBeyond(actor, permissionsOf(user), 'Tài khoản này có nhiều quyền hơn bạn.')

function changedFields(before: MockProduct, after: MockProduct) {
  return (['sku', 'name', 'category', 'status', 'price', 'stock', 'description'] as const)
    .filter((field) => before[field] !== after[field])
    .map((field) => ({
      field,
      before: before[field] === null ? null : String(before[field]),
      after: after[field] === null ? null : String(after[field]),
    }))
}

function startTransfer(user: MockUser, values: Pick<Transfer, 'type' | 'file_name' | 'total'>) {
  const transfer: Transfer = {
    id: newId(),
    resource: 'products',
    status: 'queued',
    succeeded: 0,
    failed: 0,
    errors: [],
    user: { id: user.id, name: user.name },
    created_at: new Date().toISOString(),
    finished_at: null,
    ...values,
  }
  db.transfers.unshift(transfer)
  setTimeout(() => {
    Object.assign(transfer, { status: 'running', succeeded: Math.floor(transfer.total / 2) })
    persist()
  }, TRANSFER_MS)
  setTimeout(() => {
    Object.assign(transfer, {
      status: 'completed',
      succeeded: transfer.total,
      finished_at: new Date().toISOString(),
    })
    db.notifications.unshift({
      id: newId(),
      title: `Đã xử lý xong ${transfer.file_name}`,
      body: null,
      link: '/transfers',
      read_at: null,
      created_at: new Date().toISOString(),
    })
    persist()
  }, TRANSFER_MS * 2)
  return HttpResponse.json({ data: transfer }, { status: 202 })
}

async function uploadedFile(request: Request): Promise<File | null> {
  const file = (await request.formData()).get('file')
  return file !== null && typeof file !== 'string' ? file : null
}

function dataUrl(bytes: ArrayBuffer, type: string) {
  const binary = Array.from(new Uint8Array(bytes), (byte) => String.fromCharCode(byte)).join('')
  return `data:${type};base64,${btoa(binary)}`
}

const REPORT_GROUPS = { category: PRODUCT_CATEGORIES, status: PRODUCT_STATUSES } as const

function reportFigures(products: MockProduct[]) {
  return {
    products: products.length,
    out_of_stock: products.filter((product) => product.stock === 0).length,
    stock: products.reduce((sum, product) => sum + product.stock, 0),
    stock_value: products.reduce((sum, product) => sum + product.price * product.stock, 0),
  }
}

function productReport(group_by: keyof typeof REPORT_GROUPS, query: URLSearchParams) {
  const products = db.products.filter((product) => inPeriod(product.created_at, query))
  return {
    group_by,
    rows: REPORT_GROUPS[group_by].map((group) => ({
      group,
      ...reportFigures(products.filter((product) => product[group_by] === group)),
    })),
    totals: reportFigures(products),
  }
}

function dashboardFigures() {
  const dayOf = (iso: string) => new Date(iso).toLocaleDateString('sv', { timeZone: 'Asia/Ho_Chi_Minh' })
  const days = Array.from({ length: 30 }, (_, index) =>
    dayOf(new Date(Date.now() - (29 - index) * 86_400_000).toISOString()),
  )
  return {
    totals: {
      products: db.products.length,
      active_products: db.products.filter((product) => product.status === 'active').length,
      out_of_stock: db.products.filter((product) => product.stock === 0).length,
      users: db.users.length,
    },
    products_by_day: days.map((date) => ({
      date,
      count: db.products.filter((product) => dayOf(product.created_at) === date).length,
    })),
    products_by_category: PRODUCT_CATEGORIES.map((category) => ({
      category,
      count: db.products.filter((product) => product.category === category).length,
    })),
  }
}

const auth = [
  http.get(url('/auth/config'), () => HttpResponse.json({ password: true, microsoft: false })),
  http.post(url('/auth/login'), async ({ request }) => {
    await delay(LATENCY_MS)
    const input = (await request.json()) as { email: string; password: string }
    const user = db.users.find(
      (candidate) =>
        candidate.email === input.email?.trim().toLowerCase() &&
        candidate.password !== null &&
        candidate.password === input.password,
    )
    if (!user) return invalid({ email: ['Email hoặc mật khẩu không đúng.'] })
    if (user.status === 'locked') return invalid({ email: ['Tài khoản này đã bị khóa.'] })
    db.sessionUserId = user.id
    user.last_login_at = new Date().toISOString()
    logActivity({ action: 'signed_in', subject_type: 'session', subject_label: user.name })
    persist()
    return HttpResponse.json({ data: toMe(user) })
  }),
  http.post(
    url('/auth/logout'),
    guarded([], () => {
      db.sessionUserId = null
      return noContent()
    }),
  ),
  http.get(
    url('/auth/me'),
    guarded([], ({ user }) => HttpResponse.json({ data: toMe(user) })),
  ),
  http.patch(
    url('/auth/me'),
    guarded([], async ({ request, user }) => {
      const input = (await request.json()) as {
        name?: string
        accent_color?: string | null
        avatar_id?: string | null
      }
      const avatar = db.files.find((file) => file.id === input.avatar_id)
      if (input.avatar_id && !avatar) return invalid({ avatar_id: ['Không tìm thấy ảnh này.'] })
      if (input.name !== undefined && !input.name.trim()) return invalid({ name: ['Vui lòng nhập họ tên.'] })
      if (input.accent_color && !/^#[0-9a-f]{6}$/.test(input.accent_color))
        return invalid({ accent_color: ['Màu không hợp lệ.'] })
      if (input.name !== undefined) user.name = input.name.trim()
      if (input.accent_color !== undefined) user.accent_color = input.accent_color
      if (input.avatar_id !== undefined) user.avatar_url = avatar?.url ?? null
      return HttpResponse.json({ data: toMe(user) })
    }),
  ),
  http.put(
    url('/auth/password'),
    guarded([], async ({ request, user }) => {
      const input = (await request.json()) as { current_password: string; password: string }
      if (input.current_password !== user.password)
        return invalid({ current_password: ['Mật khẩu hiện tại không đúng.'] })
      if ((input.password ?? '').length < 8) return invalid({ password: ['Mật khẩu ít nhất 8 ký tự.'] })
      user.password = input.password
      return noContent()
    }),
  ),
]

const products = [
  http.get(
    url('/dashboard'),
    guarded([], () => HttpResponse.json(dashboardFigures())),
  ),
  http.get(
    url('/reports/products'),
    guarded(['reports.view'], ({ request }) => {
      const query = queryOf(request)
      const group_by = query.get('group_by') ?? 'category'
      if (group_by !== 'category' && group_by !== 'status')
        return invalid({ group_by: ['Cách gộp không hợp lệ.'] })
      return HttpResponse.json(productReport(group_by, query))
    }),
  ),
  http.get(
    url('/products'),
    guarded(['products.view'], ({ request }) => {
      const query = queryOf(request)
      return paginate(filterProducts(query).map(toProduct), query, [
        'sku',
        'name',
        'price',
        'stock',
        'created_at',
      ])
    }),
  ),
  http.post(
    url('/products'),
    guarded(['products.create'], async ({ request }) => {
      const input = (await request.json()) as ProductInput
      const fields = validateProduct(input)
      if (hasErrors(fields)) return invalid(fields)
      const now = new Date().toISOString()
      const product: MockProduct = {
        id: newId(),
        ...toProductFields(input),
        created_at: now,
        updated_at: now,
      }
      db.products.unshift(product)
      logActivity({
        action: 'created',
        subject_type: 'product',
        subject_label: `${product.sku} · ${product.name}`,
      })
      return HttpResponse.json({ data: toProduct(product) }, { status: 201 })
    }),
  ),
  http.post(
    url('/products/bulk-delete'),
    guarded(['products.delete'], async ({ request }) => {
      const { ids } = (await request.json()) as { ids: string[] }
      if (ids.length === 0 || ids.length > IDS_AT_ONCE)
        return invalid({ ids: ['Chọn từ 1 đến 100 sản phẩm.'] })
      const removed = db.products.filter((product) => ids.includes(product.id))
      db.products = db.products.filter((product) => !ids.includes(product.id))
      removed.forEach((product) =>
        logActivity({
          action: 'deleted',
          subject_type: 'product',
          subject_label: `${product.sku} · ${product.name}`,
        }),
      )
      return HttpResponse.json({ deleted: removed.length })
    }),
  ),
  http.post(
    url('/products/import'),
    guarded(['products.import'], async ({ request, user }) => {
      const file = await uploadedFile(request)
      if (!file || !/\.(xlsx|csv)$/i.test(file.name))
        return invalid({ file: ['Hãy chọn file .xlsx hoặc .csv.'] })
      logActivity({ action: 'imported', subject_type: 'product', subject_label: file.name })
      return startTransfer(user, { type: 'import', file_name: file.name, total: 40 })
    }),
  ),
  http.post(
    url('/products/export'),
    guarded(['products.export'], async ({ request, user }) => {
      const { ids, ...filters } = (await request.json()) as { ids?: string[] } & Record<string, string>
      if (ids && (ids.length === 0 || ids.length > IDS_AT_ONCE))
        return invalid({ ids: ['Chọn từ 1 đến 100 sản phẩm.'] })
      logActivity({ action: 'exported', subject_type: 'product', subject_label: 'san-pham.csv' })
      return startTransfer(user, {
        type: 'export',
        file_name: 'san-pham.csv',
        total: ids
          ? db.products.filter(({ id }) => ids.includes(id)).length
          : filterProducts(new URLSearchParams(filters)).length,
      })
    }),
  ),
  http.get(
    url('/products/:id'),
    guarded(['products.view'], ({ params }) => {
      const product = db.products.find(({ id }) => id === params.id)
      return product ? HttpResponse.json({ data: toProduct(product) }) : failure('not_found')
    }),
  ),
  http.put(
    url('/products/:id'),
    guarded(['products.update'], async ({ request, params }) => {
      const index = db.products.findIndex(({ id }) => id === params.id)
      const before = db.products[index]
      if (!before) return failure('not_found')
      const input = (await request.json()) as ProductInput
      const fields = validateProduct(input, before.id)
      if (hasErrors(fields)) return invalid(fields)
      const refusal = refusedStaleEdit(input.version, toProduct(before))
      if (refusal) return refusal
      const after: MockProduct = {
        ...before,
        ...toProductFields(input),
        updated_at: new Date().toISOString(),
      }
      db.products[index] = after
      logActivity({
        action: 'updated',
        subject_type: 'product',
        subject_label: `${after.sku} · ${after.name}`,
        changes: changedFields(before, after),
      })
      return HttpResponse.json({ data: toProduct(after) })
    }),
  ),
  http.delete(
    url('/products/:id'),
    guarded(['products.delete'], ({ params }) => {
      const product = db.products.find(({ id }) => id === params.id)
      if (!product) return failure('not_found')
      db.products = db.products.filter(({ id }) => id !== product.id)
      logActivity({
        action: 'deleted',
        subject_type: 'product',
        subject_label: `${product.sku} · ${product.name}`,
      })
      return noContent()
    }),
  ),
  http.post(
    url('/files'),
    guarded([], async ({ request }) => {
      const file = await uploadedFile(request)
      if (!file || !['image/png', 'image/jpeg', 'image/webp'].includes(file.type))
        return invalid({ file: ['Ảnh phải là PNG, JPG hoặc WebP.'] })
      if (file.size > 5 * 1024 * 1024) return invalid({ file: ['Ảnh tối đa 5 MB.'] })
      const stored = { id: newId(), url: dataUrl(await file.arrayBuffer(), file.type) }
      db.files.push(stored)
      return HttpResponse.json({ data: stored }, { status: 201 })
    }),
  ),
]

const transfers = [
  http.get(
    url('/transfers'),
    guarded(['transfers.view'], ({ request }) => {
      const query = queryOf(request)
      const rows = db.transfers.filter(
        (transfer) =>
          matches(query.get('q'), transfer.file_name) &&
          (!query.get('type') || transfer.type === query.get('type')) &&
          (!query.get('status') || transfer.status === query.get('status')),
      )
      return paginate(rows, query, ['created_at'])
    }),
  ),
  http.get(
    url('/transfers/:id/download'),
    guarded(['transfers.view'], ({ params }) => {
      const transfer = db.transfers.find(({ id }) => id === params.id)
      if (!transfer) return failure('not_found')
      return csvFile(transfer.file_name, [
        ['sku', 'name', 'category', 'status', 'price', 'stock'],
        ...db.products.map(({ sku, name, category, status, price, stock }) => [
          sku,
          name,
          category,
          status,
          price,
          stock,
        ]),
      ])
    }),
  ),
]

const administration = [
  http.get(
    url('/users'),
    guarded(['users.view'], ({ request }) => {
      const query = queryOf(request)
      return paginate(filterUsers(query).map(toUser), query, USER_ORDERS)
    }),
  ),
  // Before `/users/:id`, which would take "export" for an id.
  http.get(
    url('/users/export'),
    guarded(['users.view'], ({ request }) => {
      const query = queryOf(request)
      const rows = rowsToExport(db.users, filterUsers(query), query)
      if (!rows) return invalid({ ids: ['Mỗi lần chọn tối đa 100 tài khoản.'] })
      logActivity({ action: 'exported', subject_type: 'user', subject_label: 'nguoi-dung.csv' })
      persist()
      return csvFile('nguoi-dung.csv', [
        ['id', 'name', 'email', 'status', 'roles', 'last_login_at', 'created_at'],
        ...sorted(rows.map(toUser), query, USER_ORDERS).map((user) => [
          user.id,
          user.name,
          user.email,
          user.status,
          user.roles.map(({ name }) => name).join(', '),
          user.last_login_at ?? '',
          user.created_at,
        ]),
      ])
    }),
  ),
  http.post(
    url('/users'),
    guarded(['users.manage'], async ({ request, user: self }) => {
      const { version: _version, ...input } = (await request.json()) as UserInput
      const fields = validateUser(input)
      if (hasErrors(fields)) return invalid(fields)
      const refusal = refusedRolesOf(self, [], input.role_ids)
      if (refusal) return refusal
      const user: MockUser = {
        id: newId(),
        ...input,
        last_login_at: null,
        created_at: new Date().toISOString(),
      }
      db.users.unshift(user)
      logActivity({ action: 'created', subject_type: 'user', subject_label: user.name })
      return HttpResponse.json({ data: toUser(user) }, { status: 201 })
    }),
  ),
  http.get(
    url('/users/:id'),
    guarded(['users.view'], ({ params }) => {
      const user = db.users.find(({ id }) => id === params.id)
      return user ? HttpResponse.json({ data: toUser(user) }) : failure('not_found')
    }),
  ),
  http.put(
    url('/users/:id'),
    guarded(['users.manage'], async ({ request, params, user: self }) => {
      const user = db.users.find(({ id }) => id === params.id)
      if (!user) return failure('not_found')
      const { version, ...input } = (await request.json()) as UserInput
      if (user.id === self.id && input.status === 'locked')
        return failure('conflict', 'Bạn không thể khóa tài khoản của chính mình.')
      const fields = validateUser(input, user.id)
      if (hasErrors(fields)) return invalid(fields)
      const refusal =
        refusedAccount(self, user) ??
        refusedStaleEdit(version, toUser(user)) ??
        refusedRolesOf(self, user.role_ids, input.role_ids)
      if (refusal) return refusal
      Object.assign(user, input, { password: input.password || user.password })
      logActivity({ action: 'updated', subject_type: 'user', subject_label: user.name })
      return HttpResponse.json({ data: toUser(user) })
    }),
  ),
  http.delete(
    url('/users/:id'),
    guarded(['users.manage'], ({ params, user: self }) => {
      const user = db.users.find(({ id }) => id === params.id)
      if (!user) return failure('not_found')
      if (user.id === self.id) return failure('conflict', 'Bạn không thể xóa tài khoản của chính mình.')
      const refusal = refusedAccount(self, user)
      if (refusal) return refusal
      db.users = db.users.filter(({ id }) => id !== user.id)
      logActivity({ action: 'deleted', subject_type: 'user', subject_label: user.name })
      return noContent()
    }),
  ),
  http.get(
    url('/roles'),
    guarded(['roles.view', 'users.view'], () => HttpResponse.json({ data: db.roles.map(toRole) })),
  ),
  http.post(
    url('/roles'),
    guarded(['roles.manage'], async ({ request, user }) => {
      const { version: _version, ...input } = (await request.json()) as RoleInput
      const fields = validateRole(input)
      if (hasErrors(fields)) return invalid(fields)
      const refusal = refusedRole(user, [], input.permissions)
      if (refusal) return refusal
      const role = { id: newId(), is_system: false, ...input }
      db.roles.push(role)
      logActivity({ action: 'created', subject_type: 'role', subject_label: role.name })
      return HttpResponse.json({ data: toRole(role) }, { status: 201 })
    }),
  ),
  http.put(
    url('/roles/:id'),
    guarded(['roles.manage'], async ({ request, params, user }) => {
      const role = db.roles.find(({ id }) => id === params.id)
      if (!role) return failure('not_found')
      if (role.is_system) return failure('conflict', 'Không sửa được vai trò mặc định.')
      const { version, ...input } = (await request.json()) as RoleInput
      const fields = validateRole(input, role.id)
      if (hasErrors(fields)) return invalid(fields)
      const refusal =
        refusedStaleEdit(version, toRole(role)) ?? refusedRole(user, role.permissions, input.permissions)
      if (refusal) return refusal
      Object.assign(role, input)
      logActivity({ action: 'updated', subject_type: 'role', subject_label: role.name })
      return HttpResponse.json({ data: toRole(role) })
    }),
  ),
  http.delete(
    url('/roles/:id'),
    guarded(['roles.manage'], ({ params }) => {
      const role = db.roles.find(({ id }) => id === params.id)
      if (!role) return failure('not_found')
      if (role.is_system) return failure('conflict', 'Không xóa được vai trò mặc định.')
      if (toRole(role).users_count > 0)
        return failure('conflict', 'Không xóa được vai trò đang có người dùng.')
      db.roles = db.roles.filter(({ id }) => id !== role.id)
      logActivity({ action: 'deleted', subject_type: 'role', subject_label: role.name })
      return noContent()
    }),
  ),
  http.get(
    url('/activity'),
    guarded(['activity.view'], ({ request }) => {
      const query = queryOf(request)
      return paginate(filterActivity(query), query, ACTIVITY_ORDERS)
    }),
  ),
  http.get(
    url('/activity/export'),
    guarded(['activity.view'], ({ request }) => {
      const query = queryOf(request)
      const rows = rowsToExport(db.activity, filterActivity(query), query)
      if (!rows) return invalid({ ids: ['Mỗi lần chọn tối đa 100 dòng.'] })
      logActivity({ action: 'exported', subject_type: 'activity', subject_label: 'nhat-ky.csv' })
      persist()
      return csvFile('nhat-ky.csv', [
        ['id', 'created_at', 'user', 'action', 'subject_type', 'subject_label', 'ip'],
        ...sorted(rows, query, ACTIVITY_ORDERS).map((entry) => [
          entry.id,
          entry.created_at,
          entry.user?.name ?? '',
          entry.action,
          entry.subject_type,
          entry.subject_label,
          entry.ip ?? '',
        ]),
      ])
    }),
  ),
  http.get(
    url('/activity/:id'),
    guarded(['activity.view'], ({ params }) => {
      const entry = db.activity.find(({ id }) => id === params.id)
      return entry ? HttpResponse.json({ data: entry }) : failure('not_found')
    }),
  ),
  http.get(
    url('/notifications'),
    guarded([], ({ request }) => {
      const query = queryOf(request)
      const unread = db.notifications.filter(({ read_at }) => !read_at)
      const rows = query.get('unread') === 'true' ? unread : db.notifications
      return HttpResponse.json({ ...pageOf(rows, query, ['created_at']), unread: unread.length })
    }),
  ),
  http.post(
    url('/notifications/:id/read'),
    guarded([], ({ params }) => {
      const notification = db.notifications.find(({ id }) => id === params.id)
      if (!notification) return failure('not_found')
      notification.read_at ??= new Date().toISOString()
      return noContent()
    }),
  ),
  http.post(
    url('/notifications/read-all'),
    guarded([], () => {
      db.notifications.forEach((notification) => (notification.read_at ??= new Date().toISOString()))
      return noContent()
    }),
  ),
]

export const handlers = [...auth, ...products, ...transfers, ...administration]

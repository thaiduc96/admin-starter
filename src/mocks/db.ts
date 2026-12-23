import type {
  Activity,
  Me,
  Notification,
  Permission,
  Product,
  ProductCategory,
  ProductInput,
  ProductStatus,
  Role,
  StoredFile,
  Transfer,
  User,
} from '@/api/types'

export type MockUser = Omit<User, 'roles' | 'avatar_url' | 'version'> & {
  password: string | null
  role_ids: string[]
  accent_color?: string | null
  avatar_url?: string | null
}
export type MockRole = Omit<Role, 'users_count' | 'version'>
export type MockProduct = Omit<Product, 'version'>

interface Database {
  sessionUserId: string | null
  nextId: number
  users: MockUser[]
  roles: MockRole[]
  products: MockProduct[]
  transfers: Transfer[]
  activity: Activity[]
  notifications: Notification[]
  files: StoredFile[]
}

export const ALL_PERMISSIONS: Permission[] = [
  'products.view',
  'products.create',
  'products.update',
  'products.delete',
  'products.import',
  'products.export',
  'reports.view',
  'transfers.view',
  'users.view',
  'users.manage',
  'roles.view',
  'roles.manage',
  'activity.view',
]
export const PRODUCT_STATUSES: ProductStatus[] = ['draft', 'active', 'discontinued']
export const PRODUCT_CATEGORIES: ProductCategory[] = ['lighting', 'switch', 'cable', 'fan', 'appliance']

const STORAGE_KEY = 'mock-api-v2'
const OLDER_NOTIFICATIONS = 26
const PRODUCT_COUNT = 128
const MODELS: Record<ProductCategory, string[]> = {
  lighting: ['Đèn LED bulb', 'Đèn âm trần', 'Đèn tuýp LED', 'Đèn đường'],
  switch: ['Công tắc đơn', 'Ổ cắm đôi', 'Ổ cắm USB', 'Cầu dao an toàn'],
  cable: ['Dây điện đơn', 'Cáp đồng trục', 'Dây điện đôi'],
  fan: ['Quạt trần', 'Quạt đứng', 'Quạt hút'],
  appliance: ['Máy bơm nước', 'Bình nước nóng', 'Máy sấy tay'],
}
const NOTES = ['Bảo hành 24 tháng.', null, 'Dùng được ngoài trời.', null, 'Bảo hành 12 tháng.']
const PEOPLE = [
  'Nguyễn Minh An',
  'Trần Thu Hà',
  'Lê Quốc Bảo',
  'Phạm Ngọc Mai',
  'Võ Thanh Tùng',
  'Đặng Khánh Linh',
  'Bùi Gia Huy',
  'Hồ Bích Ngọc',
]

const hoursAgo = (hours: number) => new Date(Date.now() - hours * 3_600_000).toISOString()
const pick = <T>(list: readonly T[], index: number): T => list[index % list.length] as T

function seedProducts(): MockProduct[] {
  return Array.from({ length: PRODUCT_COUNT }, (_, index) => {
    const category = pick(PRODUCT_CATEGORIES, index * 7 + Math.floor(index / 9))
    const created_at = hoursAgo(index * 11 + ((index * 37) % 19))
    return {
      id: String(index + 1),
      sku: `${category.slice(0, 2).toUpperCase()}-${String(1000 + index)}`,
      name: `${pick(MODELS[category], index)} ${(index % 9) + 1}${category === 'cable' ? '.5mm' : '0W'}`,
      category,
      status: index % 11 === 0 ? 'discontinued' : index % 6 === 0 ? 'draft' : 'active',
      price: 35_000 + ((index * 7919) % 190) * 5_000,
      stock: index % 8 === 0 ? 0 : (index * 53) % 420,
      description: pick(NOTES, index),
      image: null,
      created_at,
      updated_at: created_at,
    }
  })
}

function seedUsers(): MockUser[] {
  const staff = PEOPLE.map((name, index): MockUser => ({
    id: String(index + 3),
    name,
    email: `nhanvien${index + 1}@example.test`,
    status: index === 5 ? 'locked' : 'active',
    role_ids: index % 3 === 2 ? ['3'] : ['2'],
    password: null,
    last_login_at: index === 6 ? null : hoursAgo(index * 9 + 2),
    created_at: hoursAgo(900 + index * 40),
  }))
  return [
    {
      id: '1',
      name: 'Quản trị viên',
      email: 'admin@example.test',
      status: 'active',
      role_ids: ['1'],
      password: 'password',
      last_login_at: hoursAgo(1),
      created_at: hoursAgo(2000),
    },
    {
      id: '2',
      name: 'Người chỉ xem',
      email: 'viewer@example.test',
      status: 'active',
      role_ids: ['3'],
      password: 'password',
      last_login_at: hoursAgo(30),
      created_at: hoursAgo(1500),
    },
    ...staff,
  ]
}

function seed(): Database {
  const products = seedProducts()
  const users = seedUsers()
  const ref = (index: number) => ({ id: pick(users, index).id, name: pick(users, index).name })
  return {
    sessionUserId: null,
    nextId: 1000,
    users,
    products,
    files: [],
    roles: [
      {
        id: '1',
        name: 'Quản trị viên',
        description: 'Toàn quyền trên hệ thống',
        is_system: true,
        permissions: ALL_PERMISSIONS,
      },
      {
        id: '2',
        name: 'Biên tập',
        description: 'Quản lý sản phẩm, nhập và xuất dữ liệu',
        is_system: false,
        permissions: ALL_PERMISSIONS.filter((name) => /^(products|transfers|reports)/.test(name)),
      },
      {
        id: '3',
        name: 'Chỉ xem',
        description: null,
        is_system: false,
        permissions: ['products.view'],
      },
    ],
    transfers: [
      {
        id: '1',
        type: 'import',
        resource: 'products',
        status: 'completed',
        file_name: 'san-pham-thang-12.xlsx',
        total: 240,
        succeeded: 237,
        failed: 3,
        errors: [
          { row: 18, message: 'Giá bán phải là số.' },
          { row: 77, message: 'Thiếu tên sản phẩm.' },
          { row: 131, message: 'Nhóm "Khác" không tồn tại.' },
        ],
        user: ref(3),
        created_at: hoursAgo(26),
        finished_at: hoursAgo(25.9),
      },
      {
        id: '2',
        type: 'export',
        resource: 'products',
        status: 'completed',
        file_name: 'san-pham.csv',
        total: 128,
        succeeded: 128,
        failed: 0,
        errors: [],
        user: ref(0),
        created_at: hoursAgo(50),
        finished_at: hoursAgo(49.9),
      },
      {
        id: '3',
        type: 'import',
        resource: 'products',
        status: 'failed',
        file_name: 'bang-gia-cu.xlsx',
        total: 0,
        succeeded: 0,
        failed: 0,
        errors: [{ row: 1, message: 'Thiếu cột sku.' }],
        user: ref(4),
        created_at: hoursAgo(75),
        finished_at: hoursAgo(75),
      },
    ],
    activity: Array.from({ length: 60 }, (_, index): Activity => {
      const product = pick(products, index * 5)
      const action = pick(
        ['updated', 'created', 'updated', 'signed_in', 'deleted', 'exported'] as const,
        index,
      )
      return {
        id: String(index + 1),
        action,
        subject_type: action === 'signed_in' ? 'session' : 'product',
        subject_label: action === 'signed_in' ? ref(index).name : `${product.sku} · ${product.name}`,
        user: ref(index),
        changes:
          action === 'updated'
            ? [
                { field: 'price', before: String(product.price - 5000), after: String(product.price) },
                { field: 'stock', before: '12', after: String(product.stock) },
              ]
            : [],
        ip: `10.0.0.${20 + (index % 30)}`,
        created_at: hoursAgo(index * 5 + 0.4),
      }
    }),
    notifications: [
      {
        id: '1',
        title: 'Nhập xong san-pham-thang-12.xlsx',
        body: '237 dòng thành công, 3 dòng lỗi.',
        link: '/transfers',
        read_at: null,
        created_at: hoursAgo(25.9),
      },
      {
        id: '2',
        title: '16 sản phẩm đã hết hàng',
        body: null,
        link: '/products',
        read_at: null,
        created_at: hoursAgo(30),
      },
      {
        id: '3',
        title: 'Có tài khoản mới: Hồ Bích Ngọc',
        body: null,
        link: '/users',
        read_at: hoursAgo(60),
        created_at: hoursAgo(80),
      },
      ...Array.from({ length: OLDER_NOTIFICATIONS }, (_, index): Notification => {
        const created_at = hoursAgo(100 + index * 21)
        const product = pick(products, index * 3)
        return {
          id: String(index + 4),
          title: index % 2 === 0 ? `Sắp hết hàng: ${product.name}` : `Xuất xong san-pham-${index + 1}.csv`,
          body: index % 2 === 0 ? `Mã ${product.sku} còn dưới 10 sản phẩm.` : null,
          link: index % 2 === 0 ? '/products' : '/transfers',
          read_at: created_at,
          created_at,
        }
      }),
    ],
  }
}

function load(): Database {
  const stored = sessionStorage.getItem(STORAGE_KEY)
  return stored ? (JSON.parse(stored) as Database) : seed()
}

export let db = load()

/** Keeps changes across a reload of the tab. An uploaded image may exceed the quota; it is then only lost on reload. */
export function persist() {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(db))
  } catch (error) {
    console.warn('The mock data could not be stored', error)
  }
}

export function resetDatabase() {
  sessionStorage.removeItem(STORAGE_KEY)
  db = seed()
}

export const newId = () => String(db.nextId++)

export const currentUser = () => db.users.find((user) => user.id === db.sessionUserId) ?? null

const rolesOf = (user: Pick<MockUser, 'role_ids'>) =>
  db.roles.filter((role) => user.role_ids.includes(role.id))

export const permissionsOf = (user: Pick<MockUser, 'role_ids'>) => [
  ...new Set(rolesOf(user).flatMap((role) => role.permissions)),
]

export function toMe(user: MockUser): Me {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    avatar_url: user.avatar_url ?? null,
    accent_color: user.accent_color ?? null,
    roles: rolesOf(user).map((role) => role.name),
    permissions: permissionsOf(user),
  }
}

/** A short hash: the same fields make the same version. The order of roles and permissions means nothing. */
function versionOf(...fields: unknown[]) {
  let hash = 0x811c9dc5
  const text = JSON.stringify(fields.map((field) => (Array.isArray(field) ? field.toSorted() : field)))
  for (const character of text) hash = Math.imul(hash ^ (character.codePointAt(0) ?? 0), 0x01000193)
  return (hash >>> 0).toString(16)
}

export const toProduct = (product: MockProduct): Product => {
  const { sku, name, category, status, price, stock, description, image } = product
  return {
    ...product,
    version: versionOf(sku, name, category, status, price, stock, description, image?.id),
  }
}

export function toUser({
  password: _password,
  role_ids,
  accent_color: _accentColor,
  avatar_url = null,
  ...user
}: MockUser): User {
  const owner = db.users.find((candidate) => candidate.id === user.id)
  return {
    ...user,
    avatar_url,
    roles: owner ? rolesOf(owner).map(({ id, name }) => ({ id, name })) : [],
    version: versionOf(user.name, user.email, user.status, role_ids),
  }
}

export const toRole = (role: MockRole): Role => ({
  ...role,
  users_count: db.users.filter((user) => user.role_ids.includes(role.id)).length,
  version: versionOf(role.name, role.description, role.permissions),
})

export function toProductFields({ image_id, version: _version, ...input }: ProductInput) {
  return { ...input, image: db.files.find((file) => file.id === image_id) ?? null }
}

export function logActivity(
  entry: Pick<Activity, 'action' | 'subject_type' | 'subject_label'> & { changes?: Activity['changes'] },
) {
  const user = currentUser()
  db.activity.unshift({
    id: newId(),
    changes: [],
    ip: '127.0.0.1',
    ...entry,
    user: user && { id: user.id, name: user.name },
    created_at: new Date().toISOString(),
  })
}

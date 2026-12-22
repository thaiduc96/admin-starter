import { createMemoryHistory } from '@tanstack/react-router'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { beforeAll, describe, expect, it } from 'vitest'
import { App } from '@/app/app'
import { createAppRouter } from '@/app/router'
import { db } from '@/mocks/db'
import { server } from '@/mocks/server'

const COMPILE_TIMEOUT_MS = 60_000
const ADMIN = '1'
const VIEWER = '2'

function openApp(path: string, userId: string | null = ADMIN) {
  db.sessionUserId = userId
  const router = createAppRouter({ history: createMemoryHistory({ initialEntries: [path] }) })
  render(<App router={router} />)
  return { router, user: userEvent.setup() }
}

async function signIn(user: ReturnType<typeof userEvent.setup>, password = 'password') {
  await user.type(await screen.findByLabelText('Email'), 'admin@example.test')
  await user.type(screen.getByLabelText('Mật khẩu'), password)
  await user.click(screen.getByRole('button', { name: 'Đăng nhập' }))
}

// Compiling the largest page takes seconds on a busy machine. Done here, no test waits for it.
beforeAll(() => import('@/features/products/products-page'), COMPILE_TIMEOUT_MS)

describe('signing in', () => {
  it('sends a guest to the login page and back to the page they asked for', async () => {
    const { user, router } = openApp('/products?status=draft', null)
    await signIn(user)
    expect(await screen.findByRole('heading', { name: 'Sản phẩm' })).toBeVisible()
    expect(router.state.location.search).toEqual({ status: 'draft' })
  })

  it('shows why a sign-in was refused', async () => {
    const { user } = openApp('/login', null)
    await signIn(user, 'wrong')
    expect(await screen.findByRole('alert')).toHaveTextContent('Email hoặc mật khẩu không đúng.')
  })

  it.each(['//evil.example', '/\\evil.example', 'https://evil.example'])(
    'never returns to another site: %s',
    async (target) => {
      const { user, router } = openApp(`/login?return_to=${encodeURIComponent(target)}`, null)
      await signIn(user)
      await screen.findByRole('heading', { name: /Xin chào/ })
      expect(router.state.location.pathname).toBe('/')
    },
  )

  it('offers Microsoft when the backend has it on', async () => {
    server.use(
      http.get('*/api/v1/auth/config', () => HttpResponse.json({ password: false, microsoft: true })),
    )
    openApp('/login?return_to=/users', null)
    expect(await screen.findByRole('link', { name: 'Đăng nhập bằng Microsoft' })).toHaveAttribute(
      'href',
      '/api/v1/auth/microsoft/redirect?return_to=%2Fusers',
    )
    expect(screen.queryByLabelText('Mật khẩu')).not.toBeInTheDocument()
  })

  it('goes back to the login page when the session has ended', async () => {
    const { user } = openApp('/products')
    await screen.findByText('LI-1000')
    db.sessionUserId = null
    await user.click(screen.getByRole('button', { name: 'Trang sau' }))
    expect(await screen.findByRole('heading', { name: 'Đăng nhập' })).toBeVisible()
  })
})

describe('permissions', () => {
  it('hides what the user may not do', async () => {
    openApp('/products', VIEWER)
    await screen.findByText('LI-1000')
    expect(screen.queryByRole('button', { name: 'Thêm sản phẩm' })).not.toBeInTheDocument()
    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Người dùng' })).not.toBeInTheDocument()
  })

  it('refuses a page the user may not see', async () => {
    openApp('/users', VIEWER)
    expect(await screen.findByText('Bạn không có quyền xem trang này')).toBeVisible()
  })
})

describe('products', () => {
  it('searches, and keeps the search in the address', async () => {
    const { user, router } = openApp('/products')
    await user.type(await screen.findByRole('searchbox'), 'quat tran')
    await waitFor(() => expect(router.state.location.search).toEqual({ q: 'quat tran' }))
    await waitFor(() =>
      screen
        .getAllByRole('row')
        .slice(1)
        .forEach((row) => expect(row).toHaveTextContent('Quạt trần')),
    )
  })

  it('puts a refusal of the server on its field, then saves', async () => {
    const { user } = openApp('/products?form=new')
    const form = within(await screen.findByRole('dialog'))
    await user.type(form.getByLabelText(/Tên sản phẩm/), 'Đèn thử nghiệm')
    await user.type(form.getByLabelText(/Mã SKU/), 'LI-1000')
    await user.type(form.getByLabelText(/Giá bán/), '99000')
    await user.click(form.getByRole('button', { name: 'Lưu' }))
    expect(await form.findByText('Mã SKU này đã có.')).toBeVisible()

    await user.clear(form.getByLabelText(/Mã SKU/))
    await user.type(form.getByLabelText(/Mã SKU/), 'TEST-1')
    await user.click(form.getByRole('button', { name: 'Lưu' }))
    expect(await screen.findByText('TEST-1')).toBeVisible()
    expect(db.products[0]).toMatchObject({ sku: 'TEST-1', price: 99000, stock: 0 })
  })

  it('asks before it throws away what was typed', async () => {
    const { user } = openApp('/products?form=new')
    const name = await screen.findByRole('textbox', { name: /Tên sản phẩm/ })
    await user.type(name, 'Đèn')
    await user.click(screen.getByRole('button', { name: 'Hủy' }))
    const question = within(await screen.findByRole('alertdialog'))
    await user.click(question.getByRole('button', { name: 'Hủy' }))
    expect(name).toHaveValue('Đèn')
    expect(name).toBeVisible()
  })

  it('exports in the background and leads to the progress', async () => {
    const { user, router } = openApp('/products?status=draft')
    await user.click(await screen.findByRole('button', { name: 'Xuất Excel' }))
    await user.click(await screen.findByRole('button', { name: 'Xem tiến độ' }))
    expect(await screen.findByRole('heading', { name: 'Nhập / xuất dữ liệu' })).toBeVisible()
    expect(router.state.location.pathname).toBe('/transfers')
    expect(db.transfers[0]).toMatchObject({
      type: 'export',
      total: db.products.filter(({ status }) => status === 'draft').length,
    })
  })

  it('deletes the selected rows after a confirmation', async () => {
    const { user } = openApp('/products')
    await screen.findByText('LI-1000')
    const [, first, second] = screen.getAllByRole('checkbox')
    await user.click(first!)
    await user.click(second!)
    await user.click(screen.getByRole('button', { name: 'Xóa' }))
    await user.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Xóa' }))
    await waitFor(() => expect(screen.queryByText('LI-1000')).not.toBeInTheDocument())
    expect(db.products).toHaveLength(126)
  })
})

describe('main colour', () => {
  const primary = () => document.documentElement.style.getPropertyValue('--primary')

  it('repaints at once and is saved with the account', async () => {
    const { user } = openApp('/settings?tab=appearance')
    await user.click(await screen.findByRole('radio', { name: 'Xanh ngọc' }))
    expect(primary()).toBe('#0f766e')
    await waitFor(() => expect(db.users[0]).toMatchObject({ accent_color: '#0f766e' }))
  })

  it('comes from the account, not from what the browser remembers of somebody else', async () => {
    localStorage.setItem('accent', '#dc2626')
    openApp('/')
    await screen.findByRole('heading', { name: /Xin chào/ })
    await waitFor(() => expect(primary()).toBe('#f26524'))
  })
})

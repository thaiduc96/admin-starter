import { createMemoryHistory } from '@tanstack/react-router'
import { act, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { App } from '@/app/app'
import { queryClient } from '@/app/query-client'
import { createAppRouter } from '@/app/router'
import { db, toMe } from '@/mocks/db'
import { server } from '@/mocks/server'

const COMPILE_TIMEOUT_MS = 60_000
const ADMIN = '1'
const VIEWER = '2'

function openApp(path: string, userId: string | null = ADMIN) {
  db.sessionUserId = userId
  const router = createAppRouter({ history: createMemoryHistory({ initialEntries: [path] }) })
  render(<App router={router} />)
  // A file input's `accept` only filters the picker of the system; dropped files get past it.
  return { router, user: userEvent.setup({ applyAccept: false }) }
}

const panel = async () => within(await screen.findByRole('dialog'))
const answer = async (user: ReturnType<typeof userEvent.setup>, name: string) =>
  user.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name }))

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

  it('keeps on screen why it has to wait after too many attempts', async () => {
    const message = 'Thử lại sau 60 giây.'
    server.use(
      http.post('*/api/v1/auth/login', () =>
        HttpResponse.json({ error: { code: 'too_many_requests', message } }, { status: 429 }),
      ),
    )
    const { user } = openApp('/login', null)
    await signIn(user)
    expect(await screen.findByRole('alert')).toHaveTextContent(message)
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

  it('forgets the last page after signing out', async () => {
    const { user, router } = openApp('/products')
    await screen.findByText('LI-1000')
    await user.click(screen.getByRole('button', { name: 'Quản trị viên' }))
    await user.click(await screen.findByRole('menuitem', { name: 'Đăng xuất' }))
    expect(await screen.findByRole('heading', { name: 'Đăng nhập' })).toBeVisible()
    expect(router.state.location.href).toBe('/login')
    expect(cachedAreas()).not.toContain('products')
  })
})

const cachedAreas = () =>
  queryClient
    .getQueryCache()
    .findAll()
    .map(({ queryKey }) => queryKey[0])

describe('a session that ends while the app is open', () => {
  const SESSION_ENDED = { name: 'Phiên đăng nhập đã hết' }
  const signInDialog = async () => within(await screen.findByRole('dialog', SESSION_ENDED))

  const comeBack = () => act(() => void window.dispatchEvent(new Event('focus')))

  /** The next such request gets this answer, but only once the returned function is called. */
  function holdNext(method: 'get' | 'post', path: string, response: Response) {
    let release = () => {}
    const released = new Promise<void>((resolve) => (release = resolve))
    server.use(http[method](`*/api/v1${path}`, () => released.then(() => response), { once: true }))
    return () =>
      act(async () => {
        release()
        await new Promise((resolve) => setTimeout(resolve, 200))
      })
  }

  const refusal = () =>
    HttpResponse.json({ error: { code: 'unauthenticated', message: 'Hết phiên.' } }, { status: 401 })
  const adminAccount = () => HttpResponse.json({ data: toMe(db.users.find(({ id }) => id === ADMIN)!) })

  async function typeNewProduct() {
    const app = openApp('/products?form=new')
    const form = await panel()
    await app.user.type(form.getByLabelText(/Tên sản phẩm/), 'Đèn gõ dở')
    await app.user.type(form.getByLabelText(/Mã SKU/), 'DO-1')
    await app.user.type(form.getByLabelText(/Giá bán/), '1000')
    return { ...app, form, save: () => app.user.click(form.getByRole('button', { name: 'Lưu' })) }
  }

  /** A new product half typed in, and a save that the server refuses because the session is over. */
  async function saveTooLate() {
    const app = await typeNewProduct()
    db.sessionUserId = null
    await app.save()
    await signInDialog()
    return app
  }

  async function signInAgain(user: ReturnType<typeof userEvent.setup>) {
    await user.type(await (await signInDialog()).findByLabelText('Mật khẩu'), 'password{Enter}')
    await waitFor(() => expect(screen.queryByRole('dialog', SESSION_ENDED)).not.toBeInTheDocument())
  }

  it('keeps what was typed until the same account has signed in again', async () => {
    const { user, form, save } = await saveTooLate()
    // The dialog says it all; a message beside it would say it twice.
    expect(document.querySelector('[data-sonner-toast]')).toBeNull()
    await user.keyboard('{Escape}')
    await signInAgain(user)
    expect(form.getByLabelText(/Tên sản phẩm/)).toHaveValue('Đèn gõ dở')
    await save()
    await waitFor(() => expect(db.products[0]?.sku).toBe('DO-1'))
  })

  it('notices another account on coming back, though nothing was refused', async () => {
    openApp('/products')
    await screen.findByText('LI-1000')
    db.sessionUserId = VIEWER
    comeBack()
    expect(await screen.findByRole('heading', { name: 'Xin chào, Người chỉ xem' })).toBeVisible()
    expect(cachedAreas()).not.toContain('products')
  })

  it('is not ended again by an answer from before the sign-in', async () => {
    const { user } = await saveTooLate()
    const arrive = holdNext('get', '/auth/me', refusal())
    comeBack()
    await signInAgain(user)
    await arrive()
    expect(screen.queryByRole('dialog', SESSION_ENDED)).not.toBeInTheDocument()
  })

  it('is not ended again by a save that was sent before the sign-in', async () => {
    const { user, form, save } = await typeNewProduct()
    const arrive = holdNext('post', '/products', refusal())
    db.sessionUserId = null
    await save()
    comeBack()
    await signInAgain(user)
    await arrive()
    // Shown once the server has said that the session goes on.
    expect(await screen.findByText(/Thao tác vừa rồi chưa được thực hiện/)).toBeInTheDocument()
    expect(screen.queryByRole('dialog', SESSION_ENDED)).not.toBeInTheDocument()
    expect(form.getByLabelText(/Tên sản phẩm/)).toHaveValue('Đèn gõ dở')
    await save()
    await waitFor(() => expect(db.products[0]?.sku).toBe('DO-1'))
  })

  it('is noticed on a page that asks again before a slow server has answered', async () => {
    openApp('/products')
    await screen.findByText('LI-1000')
    server.use(
      http.get('*/api/v1/auth/me', async () => {
        await new Promise((resolve) => setTimeout(resolve, 400))
        return refusal()
      }),
    )
    db.sessionUserId = null
    // Joins a list still under way, so that its refusal arrives however slow the machine is.
    const poll = () => void queryClient.refetchQueries({ queryKey: ['products'] }, { cancelRefetch: false })
    const polling = setInterval(poll, 100)
    try {
      expect(await signInDialog()).toBeTruthy()
    } finally {
      clearInterval(polling)
    }
  })

  it('is over when the server refuses, also if it cannot say who is signed in', async () => {
    server.use(http.get('*/api/v1/auth/me', () => new HttpResponse(null, { status: 503 })))
    queryClient.setQueryData(['me'], toMe(db.users.find(({ id }) => id === ADMIN)!))
    await saveTooLate()
  })

  it('has the cursor in the password every time, never in the readable e-mail', async () => {
    const { user } = await saveTooLate()
    const password = () => screen.getByLabelText('Mật khẩu')
    await signInDialog()
    await waitFor(() => expect(password()).toHaveFocus())
    await signInAgain(user)
    // From now on the ways to sign in are known, so the fields are there as soon as the dialog is.
    db.sessionUserId = null
    comeBack()
    await signInDialog()
    expect(password()).toHaveFocus()
  })

  it('leaves the pages of the next account alone when an answer about the last one arrives', async () => {
    const { user } = await saveTooLate()
    const arrive = holdNext('get', '/auth/me', adminAccount())
    comeBack()
    const email = await (await signInDialog()).findByLabelText('Email')
    await user.clear(email)
    await user.type(email, 'viewer@example.test')
    await user.type(screen.getByLabelText('Mật khẩu'), 'password{Enter}')
    await screen.findByRole('heading', { name: 'Xin chào, Người chỉ xem' })
    const pages = () => queryClient.getQueryCache().findAll({ queryKey: ['dashboard'] })
    await waitFor(() => expect(pages()).toHaveLength(1))
    const [shown] = pages()
    await arrive()
    expect(pages()[0]).toBe(shown)
  })

  it('keeps a new name when an answer from before the save arrives', async () => {
    const { user } = openApp('/settings')
    const name = await screen.findByRole('textbox', { name: /Họ tên/ })
    const arrive = holdNext('get', '/auth/me', adminAccount())
    comeBack()
    await user.clear(name)
    await user.type(name, 'Tên Mới')
    await user.click(screen.getByRole('button', { name: 'Lưu' }))
    expect(await screen.findByRole('button', { name: 'Tên Mới' })).toBeVisible()
    await arrive()
    expect(screen.getByRole('button', { name: 'Tên Mới' })).toBeVisible()
  })

  it('stays signed out when an answer from before the sign-out arrives', async () => {
    const { user, router } = openApp('/products')
    await screen.findByText('LI-1000')
    const arrive = holdNext('get', '/auth/me', adminAccount())
    comeBack()
    await user.click(screen.getByRole('button', { name: 'Quản trị viên' }))
    await user.click(await screen.findByRole('menuitem', { name: 'Đăng xuất' }))
    expect(await screen.findByRole('heading', { name: 'Đăng nhập' })).toBeVisible()
    await arrive()
    expect(router.state.location.href).toBe('/login')
  })

  it('can still change the account when it ended over an open question', async () => {
    const { user, router } = openApp('/products?form=new')
    await user.type((await panel()).getByLabelText(/Tên sản phẩm/), 'Đèn gõ dở')
    await user.keyboard('{Escape}')
    await screen.findByRole('alertdialog')
    db.sessionUserId = null
    await act(() => queryClient.refetchQueries({ queryKey: ['me'] }))
    await user.click((await signInDialog()).getByRole('button', { name: 'Đăng nhập bằng tài khoản khác' }))
    await answer(user, 'Bỏ thay đổi')
    expect(await screen.findByRole('heading', { name: 'Đăng nhập' })).toBeVisible()
    expect(router.state.location.href).toBe('/login')
  })

  it('starts over when somebody else has signed in, also in another tab', async () => {
    const { router } = await saveTooLate()
    db.sessionUserId = VIEWER
    comeBack()
    expect(await screen.findByRole('heading', { name: 'Xin chào, Người chỉ xem' })).toBeVisible()
    expect(router.state.location.href).toBe('/')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(cachedAreas()).not.toContain('products')
  })
})

describe('permissions', () => {
  it('hides what the user may not do', async () => {
    openApp('/products', VIEWER)
    await screen.findByText('LI-1000')
    expect(screen.queryByRole('button', { name: 'Thêm sản phẩm' })).not.toBeInTheDocument()
    expect(screen.queryByRole('checkbox', { name: /^Chọn/ })).not.toBeInTheDocument()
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
    const [first, second] = screen.getAllByRole('checkbox', { name: 'Chọn dòng' })
    await user.click(first!)
    await user.click(second!)
    await user.click(screen.getByRole('button', { name: 'Xóa' }))
    await user.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Xóa' }))
    await waitFor(() => expect(screen.queryByText('LI-1000')).not.toBeInTheDocument())
    expect(db.products).toHaveLength(126)
  })

  it('says so when the selected rows had been deleted already', async () => {
    const { user } = openApp('/products')
    await screen.findByText('LI-1000')
    await user.click(screen.getAllByRole('checkbox', { name: 'Chọn dòng' })[0]!)
    db.products.shift()
    await user.click(screen.getByRole('button', { name: 'Xóa' }))
    await answer(user, 'Xóa')
    expect(await screen.findByText('Mục bạn chọn đã bị xóa từ trước.')).toBeVisible()
  })

  it('exports only the selected rows', async () => {
    const { user } = openApp('/products')
    await screen.findByText('LI-1000')
    await user.click(screen.getAllByRole('checkbox', { name: 'Chọn dòng' })[0]!)
    await user.click(screen.getByRole('button', { name: 'Xuất dòng đã chọn' }))
    await waitFor(() => expect(db.transfers[0]).toMatchObject({ type: 'export', total: 1 }))
  })

  it('narrows the list to what is out of stock', async () => {
    const { user, router } = openApp('/products')
    await user.click(await screen.findByRole('checkbox', { name: 'Hết hàng' }))
    await waitFor(() => expect(router.state.location.search).toEqual({ out_of_stock: true }))
    const total = db.products.filter(({ stock }) => stock === 0).length
    expect(await screen.findByText(`1–${total} trong ${total}`)).toBeVisible()
  })

  it('opens the details from the name, by an address that can be sent on', async () => {
    const { user, router } = openApp('/products')
    const [product] = db.products
    await user.click(await screen.findByRole('button', { name: product!.name }))
    expect((await panel()).getByText('LI-1000')).toBeVisible()
    expect(router.state.location.searchStr).toBe('?view=1')
    await user.click((await panel()).getByRole('button', { name: 'Sửa' }))
    expect((await panel()).getByLabelText(/Mã SKU/)).toHaveValue('LI-1000')
    expect(router.state.location.searchStr).toBe('?form=1')
    await user.keyboard('{Escape}')
    await waitFor(() => expect(screen.getByRole('button', { name: product!.name })).toHaveFocus())
  })

  it('still opens an address that quotes the id', async () => {
    openApp('/products?form=%221%22')
    expect((await panel()).getByLabelText(/Mã SKU/)).toHaveValue('LI-1000')
  })

  it.each(['view', 'form'])('closes ?%s= of a product that is gone, and says so', async (key) => {
    const { router } = openApp(`/products?${key}=999999`)
    expect(await screen.findByText('Không tìm thấy dữ liệu.')).toBeVisible()
    await waitFor(() => expect(router.state.location.search).toEqual({}))
  })

  it('deletes from the details of a product that is not on the page', async () => {
    const { user } = openApp('/products?view=100')
    await user.click((await panel()).getByRole('button', { name: 'Xóa' }))
    await answer(user, 'Xóa')
    expect(await screen.findByText('Đã xóa 1 sản phẩm.')).toBeVisible()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('stores the picture with the form, keeps it, and removes it', async () => {
    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:test/1')
    const { user } = openApp('/products?form=1')
    const save = async () => {
      await user.click((await panel()).getByRole('button', { name: 'Lưu' }))
      await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    }
    const edit = async () => {
      await user.click(screen.getByRole('button', { name: `Thao tác: ${db.products[0]!.name}` }))
      await user.click(await screen.findByRole('menuitem', { name: 'Sửa' }))
    }
    const picture = (type: string) => new File(['x'], 'den.png', { type })

    await user.upload((await panel()).getByLabelText('Hình ảnh'), picture('text/plain'))
    await user.click((await panel()).getByRole('button', { name: 'Lưu' }))
    expect(await screen.findByText('Ảnh phải là PNG, JPG hoặc WebP.')).toBeVisible()
    expect(db.files).toHaveLength(0)

    await user.upload((await panel()).getByLabelText('Hình ảnh', { selector: 'input' }), picture('image/png'))
    await save()
    expect(db.products[0]!.image).toEqual(db.files[0])

    await edit()
    await save()
    expect(db.products[0]!.image).toEqual(db.files[0])

    await edit()
    await user.click((await panel()).getByRole('button', { name: 'Gỡ ảnh' }))
    await save()
    expect(db.products[0]!.image).toBeNull()
  })
})

describe('an edit of a record that changed after its form was opened', () => {
  it.each([
    ['product', '/products?form=1', /Tên sản phẩm/, () => db.products[0]!],
    ['user', '/users/3', /Họ tên/, () => db.users.find(({ id }) => id === '3')!],
    ['role', '/roles?form=3', /Tên vai trò/, () => db.roles.find(({ id }) => id === '3')!],
  ])('is refused for a %s, and the form keeps what was typed', async (_kind, path, label, record) => {
    const { user } = openApp(path)
    const name = await screen.findByRole('textbox', { name: label })
    await user.clear(name)
    await user.type(name, 'Của tôi')
    Object.assign(record(), { name: 'Của người khác' })
    // What signing in again does: it must not pass off the new version as the one the user saw.
    await act(() => queryClient.invalidateQueries())
    await user.click(screen.getByRole('button', { name: 'Lưu' }))
    expect(await screen.findByRole('alert')).toHaveTextContent(/Có người vừa thay đổi/)
    expect(name).toHaveValue('Của tôi')
    expect(record().name).toBe('Của người khác')
  })
})

describe('a rule that refuses a form', () => {
  const refuse = (method: 'put' | 'patch', path: string) =>
    server.use(
      http[method](`*/api/v1${path}`, () =>
        HttpResponse.json({ error: { code: 'conflict', message: 'Đang được kiểm kê.' } }, { status: 409 }),
      ),
    )

  it('is explained in the drawer, which stays open', async () => {
    refuse('put', '/products/:id')
    const { user } = openApp('/products?form=1')
    await user.click((await panel()).getByRole('button', { name: 'Lưu' }))
    expect(await (await panel()).findByRole('alert')).toHaveTextContent('Đang được kiểm kê.')
    expect(screen.getAllByText('Đang được kiểm kê.')).toHaveLength(1)
  })

  it('is explained on the settings page', async () => {
    refuse('patch', '/auth/me')
    const { user } = openApp('/settings')
    await user.type(await screen.findByLabelText(/Họ tên/), ' A')
    await user.click(screen.getByRole('button', { name: 'Lưu' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Đang được kiểm kê.')
  })
})

describe('transfers', () => {
  it('saves a file under the name the server gives it', async () => {
    const saved: string[] = []
    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:test/1')
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
      saved.push(this.download)
    })
    server.use(
      http.get(
        '*/api/v1/transfers/:id/download',
        () =>
          new HttpResponse('sku', {
            headers: {
              'Content-Disposition': `attachment; filename="gia.csv"; filename*=UTF-8''gi%C3%A1.csv`,
            },
          }),
      ),
    )
    const { user } = openApp('/transfers')
    await user.click(await screen.findByRole('button', { name: 'Tải file: san-pham.csv' }))
    await waitFor(() => expect(saved).toEqual(['giá.csv']))
  })
})

describe('activity', () => {
  it('shows what one user did, until the filter is taken off', async () => {
    const { user, router } = openApp('/users')
    await user.click(await screen.findByRole('button', { name: 'Thao tác: Lê Quốc Bảo' }))
    await user.click(await screen.findByRole('menuitem', { name: 'Xem nhật ký' }))
    await user.click(await screen.findByRole('button', { name: 'Bỏ lọc: Người thực hiện: Lê Quốc Bảo' }))
    expect(router.state.location.pathname).toBe('/activity')
    await waitFor(() => expect(router.state.location.search).toEqual({}))
  })
})

describe('roles', () => {
  it('gives "view" along with any other permission, and takes the others away with it', async () => {
    const { user } = openApp('/roles?form=3')
    const permission = async (name: string) => (await panel()).getByRole('checkbox', { name })
    await user.click(await permission('Người dùng: Quản lý'))
    expect(await permission('Người dùng: Xem')).toBeChecked()
    await user.click(await permission('Người dùng: Xem'))
    expect(await permission('Người dùng: Quản lý')).not.toBeChecked()
  })
})

describe('quick search', () => {
  it('gives the focus back, also after the form it opened', async () => {
    const { user } = openApp('/products')
    const opener = await screen.findByRole('button', { name: 'Thêm sản phẩm' })
    opener.focus()
    await user.keyboard('{Control>}k{/Control}')
    await screen.findByRole('dialog', { name: 'Tìm nhanh' })
    await user.keyboard('{Escape}')
    await waitFor(() => expect(opener).toHaveFocus())

    await user.keyboard('{Control>}k{/Control}')
    await user.click(await screen.findByRole('option', { name: 'Thêm sản phẩm' }))
    await screen.findByRole('dialog', { name: 'Thêm sản phẩm' })
    await user.keyboard('{Escape}')
    await waitFor(() => expect(opener).toHaveFocus())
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

import type { QueryClient } from '@tanstack/react-query'
import {
  createRootRouteWithContext,
  createRoute,
  createRouter,
  lazyRouteComponent,
  Outlet,
  parseSearchWith,
  redirect,
  stringifySearchWith,
} from '@tanstack/react-router'
import { z } from 'zod'
import type { Permission } from '@/api/types'
import { CrashPage, ForbiddenPage, NotFoundPage } from '@/components/error-pages'
import { LoadingPage } from '@/components/loading-page'
import { AppLayout } from '@/components/layout/app-layout'
import { activitySearchSchema } from '@/features/activity/search'
import { LoginPage } from '@/features/auth/login-page'
import { notificationSearchSchema } from '@/features/notifications/search'
import { productSearchSchema } from '@/features/products/search'
import { reportSearchSchema } from '@/features/reports/search'
import { roleSearchSchema } from '@/features/roles/search'
import { settingsSearchSchema } from '@/features/settings/search'
import { transferSearchSchema } from '@/features/transfers/search'
import { userSearchSchema } from '@/features/users/search'
import { isAllowed, useMe } from './auth'
import { config } from './config'
import { queryClient } from './query-client'
import { meQuery } from './session'

/** Only a path of this app: `//evil.example` and `/\evil.example` are other sites to a browser. */
const localPath = z.string().regex(/^\/(?![/\\])/)

const rootRoute = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  component: Outlet,
  notFoundComponent: NotFoundPage,
})

const loginRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/login',
  validateSearch: z.object({
    return_to: localPath.optional().catch(undefined),
    error: z.coerce.string().optional().catch(undefined),
  }),
  beforeLoad: ({ context }) => context.queryClient.ensureQueryData(meQuery).then(() => undefined),
  component: LoginPage,
})

const appRoute = createRoute({
  getParentRoute: () => rootRoute,
  id: 'app',
  beforeLoad: async ({ context, location }) => {
    const me = await context.queryClient.ensureQueryData(meQuery)
    if (!me) throw redirect({ to: '/login', search: { return_to: location.href } })
  },
  component: AppLayout,
  notFoundComponent: NotFoundPage,
})

/** Shows the page to a user with any of the permissions, and "no access" to everybody else. */
function guarded(anyOf: readonly Permission[], Page: ReturnType<typeof lazyRouteComponent>) {
  const GuardedPage = () => (isAllowed(useMe(), anyOf) ? <Page /> : <ForbiddenPage />)
  // The router loads the page's code through this before it renders the route.
  return Object.assign(GuardedPage, { preload: Page.preload })
}

const inApp = { getParentRoute: () => appRoute }

const dashboardRoute = createRoute({
  ...inApp,
  path: '/',
  component: lazyRouteComponent(() => import('@/features/dashboard/dashboard-page'), 'DashboardPage'),
})
const reportsRoute = createRoute({
  ...inApp,
  path: '/reports',
  validateSearch: reportSearchSchema,
  component: guarded(
    ['reports.view'],
    lazyRouteComponent(() => import('@/features/reports/reports-page'), 'ReportsPage'),
  ),
})
const notificationsRoute = createRoute({
  ...inApp,
  path: '/notifications',
  validateSearch: notificationSearchSchema,
  component: lazyRouteComponent(
    () => import('@/features/notifications/notifications-page'),
    'NotificationsPage',
  ),
})
const productsRoute = createRoute({
  ...inApp,
  path: '/products',
  validateSearch: productSearchSchema,
  component: guarded(
    ['products.view'],
    lazyRouteComponent(() => import('@/features/products/products-page'), 'ProductsPage'),
  ),
})
const transfersRoute = createRoute({
  ...inApp,
  path: '/transfers',
  validateSearch: transferSearchSchema,
  component: guarded(
    ['transfers.view'],
    lazyRouteComponent(() => import('@/features/transfers/transfers-page'), 'TransfersPage'),
  ),
})
const usersRoute = createRoute({
  ...inApp,
  path: '/users',
  validateSearch: userSearchSchema,
  component: guarded(
    ['users.view'],
    lazyRouteComponent(() => import('@/features/users/users-page'), 'UsersPage'),
  ),
})
const userCreateRoute = createRoute({
  ...inApp,
  path: '/users/new',
  component: guarded(
    ['users.manage'],
    lazyRouteComponent(() => import('@/features/users/user-form-page'), 'UserCreatePage'),
  ),
})
const userEditRoute = createRoute({
  ...inApp,
  path: '/users/$userId',
  component: guarded(
    ['users.manage'],
    lazyRouteComponent(() => import('@/features/users/user-form-page'), 'UserEditPage'),
  ),
})
const rolesRoute = createRoute({
  ...inApp,
  path: '/roles',
  validateSearch: roleSearchSchema,
  component: guarded(
    ['roles.view'],
    lazyRouteComponent(() => import('@/features/roles/roles-page'), 'RolesPage'),
  ),
})
const activityRoute = createRoute({
  ...inApp,
  path: '/activity',
  validateSearch: activitySearchSchema,
  component: guarded(
    ['activity.view'],
    lazyRouteComponent(() => import('@/features/activity/activity-page'), 'ActivityPage'),
  ),
})
const settingsRoute = createRoute({
  ...inApp,
  path: '/settings',
  validateSearch: settingsSearchSchema,
  component: lazyRouteComponent(() => import('@/features/settings/settings-page'), 'SettingsPage'),
})
const componentsRoute = createRoute({
  ...inApp,
  path: '/ui-kit',
  component: import.meta.env.DEV
    ? lazyRouteComponent(() => import('@/features/components-gallery/components-page'), 'ComponentsPage')
    : NotFoundPage,
})
/** Any other address: "not found" inside the layout, and a guest goes to the login page first. */
const unknownRoute = createRoute({ ...inApp, path: '$', component: NotFoundPage })

const routeTree = rootRoute.addChildren([
  loginRoute,
  appRoute.addChildren([
    dashboardRoute,
    reportsRoute,
    notificationsRoute,
    productsRoute,
    transfersRoute,
    usersRoute,
    userCreateRoute,
    userEditRoute,
    rolesRoute,
    activityRoute,
    settingsRoute,
    componentsRoute,
    unknownRoute,
  ]),
])

/**
 * Lists, objects and text in quotes are JSON in the address. Everything else is plain, so an id is
 * `?view=12`. The router keeps a value that throws here as it is.
 */
function parseJson(value: string): unknown {
  if (!/^["[{]/.test(value)) throw new SyntaxError('Plain text')
  return JSON.parse(value)
}

export const createAppRouter = (options: { history?: Parameters<typeof createRouter>[0]['history'] } = {}) =>
  createRouter({
    routeTree,
    basepath: config.basePath || '/',
    context: { queryClient },
    parseSearch: parseSearchWith(parseJson),
    stringifySearch: stringifySearchWith(JSON.stringify, parseJson),
    defaultPreload: 'intent',
    // React Query decides what is fresh.
    defaultPreloadStaleTime: 0,
    defaultErrorComponent: CrashPage,
    defaultPendingComponent: LoadingPage,
    defaultPendingMs: 400,
    ...options,
  })

export type AppRouter = ReturnType<typeof createAppRouter>

declare module '@tanstack/react-router' {
  interface Register {
    router: AppRouter
  }
}

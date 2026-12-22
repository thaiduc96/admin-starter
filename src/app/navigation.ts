import {
  ArrowLeftRightIcon,
  BellIcon,
  BlocksIcon,
  ChartColumnIcon,
  HistoryIcon,
  LayoutDashboardIcon,
  PackageIcon,
  SettingsIcon,
  ShieldCheckIcon,
  UsersIcon,
  type LucideIcon,
} from 'lucide-react'
import type { Permission } from '@/api/types'

interface NavItem {
  /** Key under `nav` in the locales. */
  label:
    | 'dashboard'
    | 'reports'
    | 'notifications'
    | 'products'
    | 'transfers'
    | 'users'
    | 'roles'
    | 'activity'
    | 'settings'
    | 'components'
  to:
    | '/'
    | '/reports'
    | '/notifications'
    | '/products'
    | '/transfers'
    | '/users'
    | '/roles'
    | '/activity'
    | '/settings'
    | '/ui-kit'
  icon: LucideIcon
  /** Shown to a user with any of these; an empty list shows it to everyone. */
  anyOf: readonly Permission[]
}

interface NavGroup {
  label: 'overview' | 'catalogue' | 'administration' | 'developer'
  items: readonly NavItem[]
}

/** The one list behind the sidebar, the breadcrumb and the quick search. */
export const NAVIGATION: readonly NavGroup[] = [
  {
    label: 'overview',
    items: [
      { label: 'dashboard', to: '/', icon: LayoutDashboardIcon, anyOf: [] },
      { label: 'reports', to: '/reports', icon: ChartColumnIcon, anyOf: ['reports.view'] },
      { label: 'notifications', to: '/notifications', icon: BellIcon, anyOf: [] },
    ],
  },
  {
    label: 'catalogue',
    items: [
      { label: 'products', to: '/products', icon: PackageIcon, anyOf: ['products.view'] },
      { label: 'transfers', to: '/transfers', icon: ArrowLeftRightIcon, anyOf: ['transfers.view'] },
    ],
  },
  {
    label: 'administration',
    items: [
      { label: 'users', to: '/users', icon: UsersIcon, anyOf: ['users.view'] },
      { label: 'roles', to: '/roles', icon: ShieldCheckIcon, anyOf: ['roles.view'] },
      { label: 'activity', to: '/activity', icon: HistoryIcon, anyOf: ['activity.view'] },
      { label: 'settings', to: '/settings', icon: SettingsIcon, anyOf: [] },
    ],
  },
  ...(import.meta.env.DEV
    ? [
        {
          label: 'developer',
          items: [{ label: 'components', to: '/ui-kit', icon: BlocksIcon, anyOf: [] }],
        } satisfies NavGroup,
      ]
    : []),
]

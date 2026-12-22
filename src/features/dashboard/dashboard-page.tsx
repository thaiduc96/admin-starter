import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { PackageCheckIcon, PackageIcon, PackageXIcon, TriangleAlertIcon, UsersIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { api, unwrap } from '@/api/client'
import { Can, useCan, useMe } from '@/app/auth'
import { EmptyState } from '@/components/empty-state'
import { PageHeader } from '@/components/page-header'
import { StatTile } from '@/components/stat-tile'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { UserAvatar } from '@/components/user-avatar'
import type { ProductSearch } from '@/features/products/search'
import { formatDateTime, formatNumber } from '@/lib/format'
import { ProductsByCategoryChart, ProductsByDayChart } from './charts'

const RECENT_COUNT = 6

function RecentActivity() {
  const { t } = useTranslation()
  const { data } = useQuery({
    queryKey: ['activity', 'recent'],
    queryFn: () => unwrap(api.GET('/activity', { params: { query: { per_page: RECENT_COUNT } } })),
  })
  return (
    <section className="rounded-lg border bg-card">
      <div className="flex items-center justify-between px-5 pt-4 pb-2">
        <h2 className="font-semibold">{t('dashboard.recentActivity')}</h2>
        <Button asChild variant="link" size="sm" className="px-0">
          <Link to="/activity">{t('dashboard.viewAll')}</Link>
        </Button>
      </div>
      <ul className="divide-y">
        {!data && (
          <li className="space-y-3 px-5 py-4">
            <Skeleton className="h-6" />
            <Skeleton className="h-6" />
          </li>
        )}
        {data?.data.map((entry) => (
          <li key={entry.id} className="flex items-center gap-3 px-5 py-3">
            <UserAvatar name={entry.user?.name ?? t('common.system')} />
            <div className="flex min-w-0 flex-1 flex-wrap items-baseline justify-between gap-x-3">
              <p className="min-w-0 break-words">
                <span className="font-medium">{entry.user?.name ?? t('common.system')}</span>{' '}
                <span className="text-muted-foreground lowercase">
                  {t(`activity.actions.${entry.action}`)}
                </span>{' '}
                {entry.action !== 'signed_in' && entry.subject_label}
              </p>
              <time dateTime={entry.created_at} className="text-xs whitespace-nowrap text-muted-foreground">
                {formatDateTime(entry.created_at)}
              </time>
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}

export function DashboardPage() {
  const { t } = useTranslation()
  const me = useMe()
  const canSeeUsers = useCan('users.view')
  const canSeeProducts = useCan('products.view')
  const { data, error, refetch } = useQuery({
    queryKey: ['dashboard'],
    queryFn: () => unwrap(api.GET('/dashboard')),
  })

  // Figures that are on screen stay there when reading them again fails.
  if (error && !data) {
    return (
      <EmptyState icon={TriangleAlertIcon} title={t('table.loadFailed')} hint={error.message}>
        <Button variant="outline" onClick={() => void refetch()}>
          {t('common.retry')}
        </Button>
      </EmptyState>
    )
  }
  const figure = (value: number | undefined) => (value === undefined ? undefined : formatNumber(value))
  const productsLink = (search: ProductSearch = {}) =>
    canSeeProducts ? { to: '/products' as const, search } : undefined
  return (
    <>
      <PageHeader title={t('dashboard.greeting', { name: me.name })} description={t('dashboard.subtitle')} />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile
          label={t('dashboard.totalProducts')}
          value={figure(data?.totals.products)}
          icon={PackageIcon}
          link={productsLink()}
        />
        <StatTile
          label={t('dashboard.activeProducts')}
          value={figure(data?.totals.active_products)}
          icon={PackageCheckIcon}
          link={productsLink({ status: 'active' })}
        />
        <StatTile
          label={t('dashboard.outOfStock')}
          value={figure(data?.totals.out_of_stock)}
          icon={PackageXIcon}
          link={productsLink({ out_of_stock: true })}
        />
        <StatTile
          label={t('dashboard.users')}
          value={figure(data?.totals.users)}
          icon={UsersIcon}
          link={canSeeUsers ? { to: '/users' } : undefined}
        />
      </div>
      <div className="grid gap-4 xl:grid-cols-[3fr_2fr]">
        {data ? <ProductsByDayChart data={data.products_by_day} /> : <Skeleton className="h-84" />}
        {data ? <ProductsByCategoryChart data={data.products_by_category} /> : <Skeleton className="h-84" />}
      </div>
      <Can permission="activity.view">
        <RecentActivity />
      </Can>
    </>
  )
}

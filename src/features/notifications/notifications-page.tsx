import { getRouteApi } from '@tanstack/react-router'
import { BellIcon, CheckCheckIcon, TriangleAlertIcon } from 'lucide-react'
import { useCallback } from 'react'
import { useTranslation } from 'react-i18next'
import { Pagination, useLastPageWhenBeyond } from '@/components/data-table/pagination'
import { EmptyState } from '@/components/empty-state'
import { PageHeader } from '@/components/page-header'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useNotifications, useReadAllNotifications } from './api'
import { NotificationItem } from './notification-item'
import type { NotificationSearch } from './search'

const route = getRouteApi('/app/notifications')
const ALL = 'all'
const UNREAD = 'unread'

export function NotificationsPage() {
  const { t } = useTranslation()
  const search = route.useSearch()
  const navigate = route.useNavigate()
  const query = useNotifications(search)
  const readAll = useReadAllNotifications()
  const { data, error } = query
  const unread = data?.unread ?? 0

  const update = useCallback(
    (patch: NotificationSearch) =>
      void navigate({ search: (previous) => ({ ...previous, ...patch }), replace: true }),
    [navigate],
  )
  const goToPage = useCallback((page: number) => update({ page: page === 1 ? undefined : page }), [update])
  useLastPageWhenBeyond(data?.meta, query.isFetching, goToPage)

  const list = (
    <section className="overflow-hidden rounded-lg border bg-card" aria-busy={query.isFetching}>
      {error && (
        <EmptyState icon={TriangleAlertIcon} title={t('table.loadFailed')} hint={error.message}>
          <Button variant="outline" onClick={() => void query.refetch()}>
            {t('common.retry')}
          </Button>
        </EmptyState>
      )}
      {!data && !error && (
        <div className="space-y-4 p-5">
          <Skeleton className="h-10" />
          <Skeleton className="h-10" />
          <Skeleton className="h-10" />
        </div>
      )}
      {data?.data.length === 0 && (
        <EmptyState
          icon={BellIcon}
          title={search.unread ? t('notifications.allRead') : t('notifications.empty')}
        />
      )}
      {data && data.data.length > 0 && (
        <ul className={`divide-y transition-opacity ${query.isPlaceholderData ? 'opacity-60' : ''}`}>
          {data.data.map((notification) => (
            <NotificationItem key={notification.id} notification={notification} />
          ))}
        </ul>
      )}
      {data && data.meta.total > 0 && (
        <Pagination
          meta={data.meta}
          onPageChange={goToPage}
          onPageSizeChange={(per_page) => update({ per_page, page: undefined })}
        />
      )}
    </section>
  )

  return (
    <div className="mx-auto w-full max-w-3xl space-y-5">
      <PageHeader title={t('notifications.title')} description={t('notifications.subtitle')}>
        <Button
          variant="outline"
          disabled={unread === 0 || readAll.isPending}
          onClick={() => readAll.mutate()}
        >
          <CheckCheckIcon />
          {t('notifications.readAll')}
        </Button>
      </PageHeader>

      <Tabs
        value={search.unread ? UNREAD : ALL}
        onValueChange={(tab) => update({ unread: tab === UNREAD || undefined, page: undefined })}
      >
        <TabsList>
          <TabsTrigger value={ALL}>{t('common.all')}</TabsTrigger>
          <TabsTrigger value={UNREAD}>
            {t('notifications.unreadTab')}
            {unread > 0 && (
              <span className="rounded-full bg-primary px-1.5 text-xs text-primary-foreground tabular-nums">
                {unread}
              </span>
            )}
          </TabsTrigger>
        </TabsList>
        {[ALL, UNREAD].map((tab) => (
          <TabsContent key={tab} value={tab} className="mt-2">
            {list}
          </TabsContent>
        ))}
      </Tabs>
    </div>
  )
}

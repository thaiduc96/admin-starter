import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { cn } from 'cn'
import { BellIcon } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { api, unwrap } from '@/api/client'
import type { Notification } from '@/api/types'
import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { formatDateTime } from '@/lib/format'

const REFRESH_MS = 60_000
const NOTIFICATIONS_KEY = ['notifications']

function NotificationRow({ notification, onOpen }: { notification: Notification; onOpen: () => void }) {
  const content = (
    <>
      <span
        className={cn(
          'mt-1.5 size-2 shrink-0 rounded-full',
          notification.read_at ? 'bg-transparent' : 'bg-primary',
        )}
        aria-hidden
      />
      <span className="min-w-0">
        <span className={cn('block', !notification.read_at && 'font-medium')}>{notification.title}</span>
        {notification.body && <span className="block text-muted-foreground">{notification.body}</span>}
        <span className="block text-xs text-muted-foreground">{formatDateTime(notification.created_at)}</span>
      </span>
    </>
  )
  const className = 'flex gap-3 px-4 py-3'
  if (!notification.link) return <div className={className}>{content}</div>
  return (
    <Link
      to={notification.link}
      onClick={onOpen}
      className={cn(className, 'outline-none hover:bg-muted focus-visible:bg-muted')}
    >
      {content}
    </Link>
  )
}

export function NotificationBell() {
  const { t } = useTranslation()
  const [isOpen, setIsOpen] = useState(false)
  const queryClient = useQueryClient()
  const { data } = useQuery({
    queryKey: NOTIFICATIONS_KEY,
    queryFn: () => unwrap(api.GET('/notifications')),
    refetchInterval: REFRESH_MS,
  })
  const readAll = useMutation({
    mutationFn: () => api.POST('/notifications/read-all'),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: NOTIFICATIONS_KEY }),
  })
  const unread = data?.unread ?? 0

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="relative"
          aria-label={unread ? t('notifications.unread', { count: unread }) : t('notifications.title')}
        >
          <BellIcon />
          {unread > 0 && (
            <span
              className="absolute top-1 right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-semibold text-white"
              aria-hidden
            >
              {unread > 9 ? '9+' : unread}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-[min(24rem,calc(100vw-2rem))] p-0">
        <div className="flex min-h-12 items-center justify-between border-b px-4 py-2">
          <h2 className="font-semibold">{t('notifications.title')}</h2>
          {unread > 0 && (
            <Button variant="ghost" size="sm" disabled={readAll.isPending} onClick={() => readAll.mutate()}>
              {t('notifications.readAll')}
            </Button>
          )}
        </div>
        <div className="max-h-96 divide-y overflow-y-auto">
          {data?.data.length === 0 && (
            <p className="px-4 py-8 text-center text-muted-foreground">{t('notifications.empty')}</p>
          )}
          {data?.data.map((notification) => (
            <NotificationRow
              key={notification.id}
              notification={notification}
              onOpen={() => setIsOpen(false)}
            />
          ))}
        </div>
      </PopoverContent>
    </Popover>
  )
}

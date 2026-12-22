import { Link } from '@tanstack/react-router'
import { BellIcon } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { useNotifications, useReadAllNotifications } from '@/features/notifications/api'
import { NotificationItem } from '@/features/notifications/notification-item'

const REFRESH_MS = 60_000
const LATEST = { per_page: 10 } as const

export function NotificationBell() {
  const { t } = useTranslation()
  const [isOpen, setIsOpen] = useState(false)
  const { data } = useNotifications(LATEST, REFRESH_MS)
  const readAll = useReadAllNotifications()
  const unread = data?.unread ?? 0
  const close = () => setIsOpen(false)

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
              className="absolute top-1 right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-danger px-1 text-[10px] font-semibold text-card"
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
        {data?.data.length === 0 && (
          <p className="px-4 py-8 text-center text-muted-foreground">{t('notifications.empty')}</p>
        )}
        <ul className="max-h-[min(24rem,60svh)] divide-y overflow-y-auto">
          {data?.data.map((notification) => (
            <NotificationItem key={notification.id} notification={notification} onOpen={close} />
          ))}
        </ul>
        <div className="border-t p-1.5">
          <Button asChild variant="ghost" size="sm" className="w-full">
            <Link to="/notifications" onClick={close}>
              {t('notifications.viewAll')}
            </Link>
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  )
}

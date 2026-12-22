import { Link } from '@tanstack/react-router'
import { cn } from 'cn'
import { CheckIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import type { Notification } from '@/api/types'
import { Button } from '@/components/ui/button'
import { formatDateTime } from '@/lib/format'
import { useReadNotification } from './api'

function Content({ notification }: { notification: Notification }) {
  const isUnread = !notification.read_at
  return (
    <>
      <span
        className={cn('mt-1.5 size-2 shrink-0 rounded-full', isUnread ? 'bg-primary' : 'bg-transparent')}
        aria-hidden
      />
      <span className="min-w-0 flex-1">
        <span className={cn('block break-words', isUnread && 'font-medium')}>{notification.title}</span>
        {notification.body && (
          <span className="block break-words text-muted-foreground">{notification.body}</span>
        )}
        <time dateTime={notification.created_at} className="block text-xs text-muted-foreground">
          {formatDateTime(notification.created_at)}
        </time>
      </span>
    </>
  )
}

/** One notification, in the bell and on the page. Opening its link marks it as read. */
export function NotificationItem({
  notification,
  onOpen,
}: {
  notification: Notification
  /** After the link was followed, e.g. to close the popover it sits in. */
  onOpen?: () => void
}) {
  const { t } = useTranslation()
  const read = useReadNotification()
  const isUnread = !notification.read_at
  const markRead = () => isUnread && read.mutate(notification.id)
  const body = 'flex min-w-0 flex-1 gap-3 py-3 pl-4'

  return (
    <li className="flex items-start">
      {notification.link ? (
        <Link
          to={notification.link}
          onClick={() => {
            markRead()
            onOpen?.()
          }}
          className={cn(body, 'outline-none hover:bg-muted focus-visible:bg-muted', !isUnread && 'pr-4')}
        >
          <Content notification={notification} />
        </Link>
      ) : (
        <div className={cn(body, !isUnread && 'pr-4')}>
          <Content notification={notification} />
        </div>
      )}
      {isUnread && (
        <Button
          variant="ghost"
          size="icon-sm"
          className="mx-2 mt-2 shrink-0 text-muted-foreground"
          aria-label={`${t('notifications.markRead')}: ${notification.title}`}
          title={t('notifications.markRead')}
          disabled={read.isPending}
          onClick={markRead}
        >
          <CheckIcon />
        </Button>
      )}
    </li>
  )
}

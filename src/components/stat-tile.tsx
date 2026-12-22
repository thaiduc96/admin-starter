import { Link, type LinkProps } from '@tanstack/react-router'
import type { LucideIcon } from 'lucide-react'
import { Skeleton } from '@/components/ui/skeleton'

interface StatTileProps {
  label: string
  /** Already formatted; undefined while it loads. */
  value: string | undefined
  icon: LucideIcon
  /** Where the figure can be looked at row by row. */
  link?: Pick<LinkProps, 'to' | 'search'>
}

const TILE = 'bg-card @container block min-w-0 rounded-lg border px-5 py-4'

/** One figure of a dashboard or a report. */
export function StatTile({ label, value, icon: Icon, link }: StatTileProps) {
  const content = (
    <>
      <div className="flex items-center justify-between gap-2 text-muted-foreground">
        <span className="truncate" title={label}>
          {label}
        </span>
        <Icon className="size-4 shrink-0" aria-hidden />
      </div>
      {value === undefined ? (
        <Skeleton className="mt-2 h-8 w-20" />
      ) : (
        <p className="mt-1 text-[clamp(1.125rem,11cqi,1.75rem)] leading-9 font-semibold tracking-tight whitespace-nowrap">
          {value}
        </p>
      )}
    </>
  )
  if (!link) return <div className={TILE}>{content}</div>
  return (
    <Link
      {...link}
      className={`${TILE} transition-colors outline-none hover:border-primary focus-visible:ring-2 focus-visible:ring-ring`}
    >
      {content}
    </Link>
  )
}

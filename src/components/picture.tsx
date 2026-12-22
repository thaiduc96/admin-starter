import { cn } from 'cn'
import { ImageOffIcon, type LucideIcon } from 'lucide-react'
import { useState } from 'react'

/** A picture of a record, or an icon in its place when it has none or its file no longer exists. */
export function Picture({
  url,
  alt = '',
  icon: Icon = ImageOffIcon,
  className,
}: {
  url: string | null | undefined
  /** Left out where the name of the record stands beside the picture. */
  alt?: string
  icon?: LucideIcon
  /** The size of the frame, and how the picture fits it. */
  className: string
}) {
  const [brokenUrl, setBrokenUrl] = useState<string>()
  if (url && url !== brokenUrl) {
    return (
      <img
        src={url}
        alt={alt}
        loading="lazy"
        onError={() => setBrokenUrl(url)}
        className={cn('shrink-0 rounded-md bg-muted', className)}
      />
    )
  }
  return (
    <span
      className={cn(
        'flex shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground',
        className,
      )}
    >
      <Icon className="size-2/5 min-h-4 min-w-4" aria-hidden />
    </span>
  )
}

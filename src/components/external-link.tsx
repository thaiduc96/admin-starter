import { cn } from 'cn'
import type { ReactNode } from 'react'

/** A page outside the app, in a tab of its own. */
export function ExternalLink({
  href,
  title,
  className,
  children,
}: {
  href: string
  title?: string
  className?: string
  children: ReactNode
}) {
  return (
    <a
      href={href}
      title={title}
      target="_blank"
      rel="noopener noreferrer"
      className={cn('text-primary underline-offset-2 hover:underline', className)}
    >
      {children}
    </a>
  )
}

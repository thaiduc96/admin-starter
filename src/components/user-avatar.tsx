import { cn } from 'cn'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'

/** "Nguyễn Minh An" gives "NA": the first and the last word. */
export function initials(name: string): string {
  const words = name.trim().split(/\s+/)
  const letters = words.length > 1 ? [words[0], words.at(-1)] : [words[0]]
  return letters.map((word) => word?.[0]?.toUpperCase() ?? '').join('')
}

export function UserAvatar({
  name,
  url,
  className,
}: {
  name: string
  url?: string | null
  className?: string
}) {
  return (
    <Avatar className={cn('size-8 text-base', className)}>
      {url && <AvatarImage src={url} alt="" className="object-cover" />}
      <AvatarFallback className="bg-accent text-[0.75em] font-medium text-accent-foreground">
        {initials(name)}
      </AvatarFallback>
    </Avatar>
  )
}

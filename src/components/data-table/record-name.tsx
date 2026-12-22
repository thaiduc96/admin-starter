import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { Picture } from '@/components/picture'

/** The name of a row, which opens the record. */
export function OpenButton({ onOpen, children }: { onOpen: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onOpen}
      className="max-w-full truncate rounded-sm text-left font-medium outline-none hover:text-primary focus-visible:ring-2 focus-visible:ring-ring"
    >
      {children}
    </button>
  )
}

/** The first cell of a row: the picture and the name of the record, which opens its details. */
export function RecordName({
  name,
  note,
  pictureUrl,
  icon,
  onOpen,
}: {
  name: string
  /** A second line under the name. */
  note?: string
  pictureUrl: string | null | undefined
  /** Shown when there is no picture. */
  icon: LucideIcon
  onOpen: () => void
}) {
  return (
    <div className="flex items-center gap-3">
      <Picture url={pictureUrl} icon={icon} className="size-9 object-cover" />
      <div className="w-max max-w-64" title={name}>
        <OpenButton onOpen={onOpen}>{name}</OpenButton>
        {note && <p className="truncate text-xs text-muted-foreground">{note}</p>}
      </div>
    </div>
  )
}

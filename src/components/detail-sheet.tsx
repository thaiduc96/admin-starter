import type { ReactNode } from 'react'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'

/** The drawer that shows a record. Mount it when needed; it is open while mounted. */
export function DetailSheet({
  title,
  description,
  footer,
  onClose,
  children,
}: {
  title: string
  description: string
  /** What can be done with the record. */
  footer?: ReactNode
  onClose: () => void
  children: ReactNode
}) {
  return (
    <Sheet open onOpenChange={(open) => !open && onClose()}>
      <SheetContent
        className="w-full gap-0 bg-card outline-none sm:max-w-xl"
        // The first control is a copy button: a focus ring there reads as if something was pressed.
        onOpenAutoFocus={(event) => {
          event.preventDefault()
          if (event.currentTarget instanceof HTMLElement) event.currentTarget.focus()
        }}
      >
        <SheetHeader className="border-b px-6 py-4">
          <SheetTitle className="pr-6 break-words">{title}</SheetTitle>
          <SheetDescription className="break-words">{description}</SheetDescription>
        </SheetHeader>
        <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5">{children}</div>
        {footer && (
          <SheetFooter className="flex-row flex-wrap justify-end border-t px-6 py-3">{footer}</SheetFooter>
        )}
      </SheetContent>
    </Sheet>
  )
}

/** The fields of a record: what each is called, and what it holds. */
export function Facts({ items }: { items: readonly (readonly [label: string, value: ReactNode])[] }) {
  return (
    <dl className="grid grid-cols-[minmax(6rem,max-content)_minmax(0,1fr)] items-baseline gap-x-6 gap-y-2.5">
      {items.map(([label, value]) => (
        <div key={label} className="contents">
          <dt className="text-muted-foreground">{label}</dt>
          <dd className="break-words">{value}</dd>
        </div>
      ))}
    </dl>
  )
}

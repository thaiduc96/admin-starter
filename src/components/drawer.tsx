import type { ComponentProps } from 'react'
import { Sheet, SheetContent } from '@/components/ui/sheet'
import { useReturnFocus } from '@/lib/return-focus'
import { cn } from 'cn'

/** A toast lies over the drawer: reading it, or using its button, is no click outside the drawer. */
const keepOpenForToast = (event: Event) => {
  if (event.target instanceof Element && event.target.closest('[data-sonner-toaster]')) event.preventDefault()
}

/** The side panel under FormSheet and DetailSheet. Mount it when needed; it is open while mounted. */
export function Drawer({
  onClose,
  onOpenAutoFocus,
  className,
  ...props
}: ComponentProps<typeof SheetContent> & { onClose: () => void }) {
  const returnFocus = useReturnFocus()
  return (
    <Sheet open onOpenChange={(open) => !open && onClose()}>
      <SheetContent
        {...props}
        className={cn('w-full gap-0 bg-card sm:max-w-xl', className)}
        onInteractOutside={keepOpenForToast}
        onOpenAutoFocus={(event) => {
          returnFocus.onOpenAutoFocus()
          onOpenAutoFocus?.(event)
        }}
        onCloseAutoFocus={returnFocus.onCloseAutoFocus}
      />
    </Sheet>
  )
}

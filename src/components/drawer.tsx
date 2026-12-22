import { cn } from 'cn'
import type { ComponentProps } from 'react'
import { Sheet, SheetContent } from '@/components/ui/sheet'
import { keepOpenForToast, useReturnFocus } from '@/lib/dialog'
import { CloseButton } from './close-button'

/** The side panel under FormSheet and DetailSheet. Mount it when needed; it is open while mounted. */
export function Drawer({
  onClose,
  onOpenAutoFocus,
  className,
  children,
  ...props
}: ComponentProps<typeof SheetContent> & { onClose: () => void }) {
  const returnFocus = useReturnFocus()
  return (
    <Sheet open onOpenChange={(open) => !open && onClose()}>
      <SheetContent
        {...props}
        className={cn('w-full gap-0 bg-card sm:max-w-xl', className)}
        showCloseButton={false}
        onInteractOutside={keepOpenForToast}
        onOpenAutoFocus={(event) => {
          returnFocus.onOpenAutoFocus()
          onOpenAutoFocus?.(event)
        }}
        onCloseAutoFocus={returnFocus.onCloseAutoFocus}
      >
        {children}
        <CloseButton />
      </SheetContent>
    </Sheet>
  )
}

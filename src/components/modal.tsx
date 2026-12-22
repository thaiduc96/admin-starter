import type { ReactNode } from 'react'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { keepOpenForToast, useReturnFocus } from '@/lib/dialog'
import { CloseButton } from './close-button'

interface ModalProps {
  title: string
  description: string
  /** Without it, the dialog stays until what is in it closes it. */
  onClose?: () => void
  onOpenAutoFocus?: (event: Event) => void
  children: ReactNode
}

/** A dialog in the middle of the page. Mount it when needed; it is open while mounted. */
export function Modal({ title, description, onClose, onOpenAutoFocus, children }: ModalProps) {
  const returnFocus = useReturnFocus()
  return (
    <Dialog open onOpenChange={(open) => !open && onClose?.()}>
      <DialogContent
        onOpenAutoFocus={(event) => {
          returnFocus.onOpenAutoFocus()
          onOpenAutoFocus?.(event)
        }}
        onCloseAutoFocus={returnFocus.onCloseAutoFocus}
        className="max-h-[calc(100svh-2rem)] overflow-y-auto"
        showCloseButton={false}
        onInteractOutside={keepOpenForToast}
      >
        <DialogHeader>
          <DialogTitle className="px-6 sm:px-0">{title}</DialogTitle>
          <DialogDescription className="break-words">{description}</DialogDescription>
        </DialogHeader>
        {children}
        {onClose && <CloseButton />}
      </DialogContent>
    </Dialog>
  )
}

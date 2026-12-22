import { useRef } from 'react'

/** What has the focus now. For an item of a menu that is about to close: the button of that menu. */
function focusedNow() {
  const focused = document.activeElement
  const menuButton = focused?.closest('[role=menu]')?.getAttribute('aria-labelledby')
  return menuButton ? document.getElementById(menuButton) : focused
}

/**
 * Gives the keyboard focus back to what had it before a drawer or a dialog opened. Radix does that only
 * for one with a trigger of its own; ours are opened by the address or by a click handler.
 */
export function useReturnFocus() {
  const opener = useRef<Element | null>(null)
  return {
    onOpenAutoFocus: () => {
      opener.current = focusedNow()
    },
    onCloseAutoFocus: (event: Event) => {
      if (!(opener.current instanceof HTMLElement) || !opener.current.isConnected) return
      event.preventDefault()
      opener.current.focus()
    },
  }
}

/**
 * For `onInteractOutside`. A toast lies over the drawer or dialog: reading it, or using its button, is no
 * click outside.
 */
export const keepOpenForToast = (event: Event) => {
  if (event.target instanceof Element && event.target.closest('[data-sonner-toaster]')) event.preventDefault()
}

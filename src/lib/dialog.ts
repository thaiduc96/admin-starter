import { useRef } from 'react'

/** Marks the list of a page, which gets the focus when what had it is gone. */
export const TAKES_FOCUS = 'data-takes-focus'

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
      event.preventDefault()
      if (opener.current instanceof HTMLElement && opener.current.isConnected) return opener.current.focus()
      // The drawer under a question may have closed first, and has given the focus back already.
      if (document.activeElement !== document.body) return
      // What had the focus may be gone, e.g. with a question or a deleted row. Then the dialog that is still
      // open is the nearest, or else the list.
      const openDialogs = document.querySelectorAll<HTMLElement>('[role=dialog][data-state=open]')
      const nearest =
        Array.from(openDialogs).at(-1) ?? document.querySelector<HTMLElement>(`[${TAKES_FOCUS}]`)
      nearest?.focus({ preventScroll: true })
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

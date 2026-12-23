import { useLayoutEffect, useRef, type FocusEvent } from 'react'
import { TAKES_FOCUS } from './dialog'

/**
 * For a list, or a box with a button that goes away when it was pressed. A row that is deleted takes its
 * button along, and with it the focus. Tab would then start at the top of the page, so the list itself takes
 * the focus instead. Spread the result on its element.
 */
export function useFocusAfterRemoval<Element extends HTMLElement>() {
  const list = useRef<Element>(null)
  const focused = useRef<HTMLElement>(null)

  useLayoutEffect(() => {
    if (!focused.current || focused.current.isConnected) return
    focused.current = null
    if (document.activeElement === document.body) list.current?.focus({ preventScroll: true })
  })

  return {
    ref: list,
    tabIndex: -1,
    // For the question before the deletion, when it closes only after the row is gone.
    [TAKES_FOCUS]: '',
    onFocus: ({ currentTarget, target }: FocusEvent<HTMLElement>) => {
      // React also reports what happens in the menus and dialogs of the list, which lie elsewhere.
      if (target !== currentTarget && currentTarget.contains(target)) focused.current = target
    },
  }
}

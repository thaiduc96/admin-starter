import { useBlocker } from '@tanstack/react-router'
import { useCallback, useEffect, useId, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { useConfirm } from '@/components/confirm'

/** The question every form asks before it throws away what was typed. */
function useDiscardQuestion() {
  const { t } = useTranslation()
  const confirm = useConfirm()
  return useCallback(
    () =>
      confirm({
        title: t('common.unsavedTitle'),
        body: t('common.unsavedBody'),
        confirmLabel: t('common.discard'),
      }),
    [confirm, t],
  )
}

/** The forms on screen that hold unsaved input. */
const unsavedForms = new Set<string>()

/** For what throws away the whole page without a navigation, such as signing out. */
export function useMayDiscardPage() {
  const mayDiscard = useDiscardQuestion()
  return async () => unsavedForms.size === 0 || (await mayDiscard())
}

/** The parts of the address that say which form is on screen, next to its path. */
const FORM_KEYS = ['form', 'tab'] as const

const formIn = (search: object) => FORM_KEYS.map((key) => (search as Record<string, unknown>)[key]).join()

export interface UnsavedChangesGuard {
  isDirty: boolean
  /** Goes away without the question: the input is saved. */
  leave: (go: () => void) => void
  /** Goes away after the question, when there is something to lose. */
  requestLeave: (go: () => void) => Promise<void>
}

/**
 * Every form uses it. Asks before anything that takes the form off the screen throws away unsaved
 * input: a link, the quick search, the back button, a reload. While the form saves, it stays.
 */
export function useUnsavedChangesGuard({
  isDirty,
  isSaving,
}: {
  isDirty: boolean
  isSaving: boolean
}): UnsavedChangesGuard {
  const mayDiscard = useDiscardQuestion()
  const isLeaving = useRef(false)
  const id = useId()

  useEffect(() => {
    if (!isDirty) return
    unsavedForms.add(id)
    return () => void unsavedForms.delete(id)
  }, [isDirty, id])

  useBlocker({
    shouldBlockFn: async ({ current, next }) => {
      const staysOpen = current.pathname === next.pathname && formIn(current.search) === formIn(next.search)
      if (staysOpen || !isDirty || isLeaving.current) return false
      if (isSaving || !(await mayDiscard())) return true
      // Otherwise the browser asks once more when the next page has to be loaded anew.
      isLeaving.current = true
      return false
    },
    enableBeforeUnload: () => isDirty && !isLeaving.current,
  })

  const leave = useCallback((go: () => void) => {
    isLeaving.current = true
    go()
  }, [])
  const requestLeave = async (go: () => void) => {
    if (isSaving) return
    if (!isDirty || (await mayDiscard())) leave(go)
  }
  return { isDirty, leave, requestLeave }
}

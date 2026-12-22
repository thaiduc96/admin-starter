import { useBlocker } from '@tanstack/react-router'
import { useCallback, useEffect, useId, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { useConfirm } from '@/components/confirm'

/** The question every form asks before it throws away what was typed. */
export function useDiscardQuestion() {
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
export const hasUnsavedInput = () => unsavedForms.size > 0

const HISTORY_BUTTONS: ReadonlySet<string> = new Set(['BACK', 'FORWARD', 'GO'])

/**
 * Asks before another page, the back button or a reload throws away unsaved input. A link within the
 * page (`#content`) leaves nothing, and neither does a drawer that closes itself after it saved.
 * Returns `leave`, for a form that goes to another page once its input is saved.
 */
export function useUnsavedChangesGuard(isDirty: boolean) {
  const mayDiscard = useDiscardQuestion()
  const isSaved = useRef(false)
  const id = useId()

  useEffect(() => {
    if (!isDirty) return
    unsavedForms.add(id)
    return () => void unsavedForms.delete(id)
  }, [isDirty, id])

  useBlocker({
    shouldBlockFn: async ({ current, next, action }) => {
      const closesDrawer =
        HISTORY_BUTTONS.has(action) && JSON.stringify(current.search) !== JSON.stringify(next.search)
      const isLeaving = current.pathname !== next.pathname || closesDrawer
      return isLeaving && isDirty && !isSaved.current && !(await mayDiscard())
    },
    enableBeforeUnload: () => isDirty && !isSaved.current,
  })
  return useCallback((go: () => void) => {
    isSaved.current = true
    go()
  }, [])
}

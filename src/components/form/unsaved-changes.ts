import { useBlocker } from '@tanstack/react-router'
import { useCallback, useRef } from 'react'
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

/**
 * For a form that is a page of its own: asks before any link, the back button or a reload leaves it
 * with unsaved input. Returns `leave`, to go away without the question once the input is saved.
 */
export function useUnsavedChangesGuard(isDirty: boolean) {
  const mayDiscard = useDiscardQuestion()
  const isSaved = useRef(false)
  useBlocker({
    shouldBlockFn: async () => isDirty && !isSaved.current && !(await mayDiscard()),
    enableBeforeUnload: () => isDirty && !isSaved.current,
  })
  return useCallback((go: () => void) => {
    isSaved.current = true
    go()
  }, [])
}

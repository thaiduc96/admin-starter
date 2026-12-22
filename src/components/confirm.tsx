import { createContext, use, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { useReturnFocus } from '@/lib/dialog'

interface Question {
  title: string
  body: string
  confirmLabel: string
}

interface ConfirmContextValue {
  ask: (question: Question) => Promise<boolean>
  /** Takes the open question off the screen, unanswered. */
  withdraw: () => void
}

const ConfirmContext = createContext<ConfirmContextValue | null>(null)

/**
 * `if (await confirm({ ... }))` before anything that cannot be undone. The question goes away with the
 * component that asks it, e.g. when somebody else has signed in.
 */
export function useConfirm() {
  const context = use(ConfirmContext)
  if (!context) throw new Error('useConfirm needs a ConfirmProvider above it')
  const { ask, withdraw } = context
  const isAsking = useRef(false)

  useEffect(
    () => () => {
      if (isAsking.current) withdraw()
    },
    [withdraw],
  )

  return useCallback(
    async (question: Question) => {
      isAsking.current = true
      const isConfirmed = await ask(question)
      isAsking.current = false
      return isConfirmed
    },
    [ask],
  )
}

export function ConfirmProvider({ children }: { children: ReactNode }) {
  const { t } = useTranslation()
  const returnFocus = useReturnFocus()
  const [question, setQuestion] = useState<Question | null>(null)
  const [isOpen, setIsOpen] = useState(false)
  const answer = useRef<(confirmed: boolean) => void>(undefined)

  const context = useMemo<ConfirmContextValue>(
    () => ({
      ask: (next) => {
        setQuestion(next)
        setIsOpen(true)
        return new Promise((resolve) => (answer.current = resolve))
      },
      withdraw: () => setIsOpen(false),
    }),
    [],
  )

  const close = (confirmed: boolean) => {
    setIsOpen(false)
    answer.current?.(confirmed)
  }

  return (
    <ConfirmContext value={context}>
      {children}
      <AlertDialog open={isOpen} onOpenChange={(open) => !open && close(false)}>
        <AlertDialogContent {...returnFocus}>
          <AlertDialogHeader>
            <AlertDialogTitle>{question?.title}</AlertDialogTitle>
            <AlertDialogDescription>{question?.body}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('common.cancel')}</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={() => close(true)}>
              {question?.confirmLabel}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </ConfirmContext>
  )
}

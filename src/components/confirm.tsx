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
  /** A question that is still open gives way to the new one, which counts as "no". */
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
  const unanswered = useRef(0)

  useEffect(
    () => () => {
      if (unanswered.current > 0) withdraw()
    },
    [withdraw],
  )

  return useCallback(
    async (question: Question) => {
      unanswered.current += 1
      const isConfirmed = await ask(question)
      unanswered.current -= 1
      return isConfirmed
    },
    [ask],
  )
}

function QuestionDialog({
  question,
  isOpen,
  onAnswer,
}: {
  question: Question
  isOpen: boolean
  onAnswer: (confirmed: boolean) => void
}) {
  const { t } = useTranslation()
  const returnFocus = useReturnFocus()
  return (
    <AlertDialog open={isOpen} onOpenChange={(open) => !open && onAnswer(false)}>
      <AlertDialogContent {...returnFocus}>
        <AlertDialogHeader>
          <AlertDialogTitle>{question.title}</AlertDialogTitle>
          <AlertDialogDescription>{question.body}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{t('common.cancel')}</AlertDialogCancel>
          <AlertDialogAction variant="destructive" onClick={() => onAnswer(true)}>
            {question.confirmLabel}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [question, setQuestion] = useState<Question & { number: number }>()
  const [isOpen, setIsOpen] = useState(false)
  const answer = useRef<(confirmed: boolean) => void>(undefined)

  const context = useMemo<ConfirmContextValue>(
    () => ({
      ask: (next) => {
        answer.current?.(false)
        setQuestion((last) => ({ ...next, number: (last?.number ?? 0) + 1 }))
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
      {/* The key mounts each question anew, so it lies over a dialog that opened after the one before. */}
      {question && (
        <QuestionDialog key={question.number} question={question} isOpen={isOpen} onAnswer={close} />
      )}
    </ConfirmContext>
  )
}

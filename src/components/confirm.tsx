import { createContext, use, useCallback, useRef, useState, type ReactNode } from 'react'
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
import { buttonVariants } from '@/components/ui/button'

interface Question {
  title: string
  body: string
  confirmLabel: string
}

const ConfirmContext = createContext<((question: Question) => Promise<boolean>) | null>(null)

/** `if (await confirm({ ... }))` before anything that cannot be undone. */
export function useConfirm() {
  const confirm = use(ConfirmContext)
  if (!confirm) throw new Error('useConfirm needs a ConfirmProvider above it')
  return confirm
}

export function ConfirmProvider({ children }: { children: ReactNode }) {
  const { t } = useTranslation()
  const [question, setQuestion] = useState<Question | null>(null)
  const [isOpen, setIsOpen] = useState(false)
  const answer = useRef<(confirmed: boolean) => void>(undefined)

  const confirm = useCallback((next: Question) => {
    setQuestion(next)
    setIsOpen(true)
    return new Promise<boolean>((resolve) => (answer.current = resolve))
  }, [])

  const close = (confirmed: boolean) => {
    setIsOpen(false)
    answer.current?.(confirmed)
  }

  return (
    <ConfirmContext value={confirm}>
      {children}
      <AlertDialog open={isOpen} onOpenChange={(open) => !open && close(false)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{question?.title}</AlertDialogTitle>
            <AlertDialogDescription>{question?.body}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('common.cancel')}</AlertDialogCancel>
            <AlertDialogAction
              className={buttonVariants({ variant: 'destructive' })}
              onClick={() => close(true)}
            >
              {question?.confirmLabel}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </ConfirmContext>
  )
}

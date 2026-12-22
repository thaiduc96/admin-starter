import { Loader2Icon } from 'lucide-react'
import { useId, type FormEventHandler, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { useConfirm } from '@/components/confirm'
import { Button } from '@/components/ui/button'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'

interface FormSheetProps {
  title: string
  description?: string
  /** Asks before closing when true. */
  isDirty: boolean
  isSubmitting: boolean
  error?: string
  readOnly?: boolean
  onSubmit: FormEventHandler<HTMLFormElement>
  onClose: () => void
  children: ReactNode
}

/** The drawer every create and edit form opens in. Mount it when needed; it is open while mounted. */
export function FormSheet({
  title,
  description,
  isDirty,
  isSubmitting,
  error,
  readOnly = false,
  onSubmit,
  onClose,
  children,
}: FormSheetProps) {
  const { t } = useTranslation()
  const confirm = useConfirm()
  const formId = useId()

  const requestClose = async () => {
    const question = {
      title: t('common.unsavedTitle'),
      body: t('common.unsavedBody'),
      confirmLabel: t('common.discard'),
    }
    if (!isDirty || (await confirm(question))) onClose()
  }

  return (
    <Sheet open onOpenChange={(open) => !open && void requestClose()}>
      <SheetContent
        className="w-full gap-0 bg-card sm:max-w-xl"
        {...(!description && { 'aria-describedby': undefined })}
      >
        <SheetHeader className="border-b px-6 py-4">
          <SheetTitle>{title}</SheetTitle>
          {description && <SheetDescription>{description}</SheetDescription>}
        </SheetHeader>
        <form
          id={formId}
          noValidate
          onSubmit={onSubmit}
          className="flex-1 space-y-5 overflow-y-auto px-6 py-5"
        >
          {error && (
            <p role="alert" className="rounded-md bg-danger-soft px-3 py-2 text-danger">
              {error}
            </p>
          )}
          {children}
        </form>
        <SheetFooter className="flex-row justify-end border-t px-6 py-3">
          <Button variant="outline" onClick={() => void requestClose()}>
            {readOnly ? t('common.close') : t('common.cancel')}
          </Button>
          {!readOnly && (
            <Button type="submit" form={formId} disabled={isSubmitting}>
              {isSubmitting && <Loader2Icon className="animate-spin" />}
              {t('common.save')}
            </Button>
          )}
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}

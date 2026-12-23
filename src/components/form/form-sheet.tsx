import { Loader2Icon } from 'lucide-react'
import { useId, type FormEventHandler, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Drawer } from '@/components/drawer'
import { Button } from '@/components/ui/button'
import { SheetDescription, SheetFooter, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { ResetButton, SaveAndAddButton } from './form-buttons'
import { FormError } from './form-error'
import type { StartOver } from './start-over'
import type { UnsavedChangesGuard } from './unsaved-changes'

interface FormSheetProps {
  title: string
  description?: string
  /** From useUnsavedChangesGuard. After a save, close with `guard.leave(onClose)`. */
  guard: UnsavedChangesGuard
  /** From useStartOver, for the button that undoes what was typed. */
  restart: StartOver
  isSubmitting: boolean
  error?: string
  readOnly?: boolean
  onSubmit: FormEventHandler<HTMLFormElement>
  /** For a new record: saves it and starts over with an empty form. */
  onSaveAndAdd?: () => void
  onClose: () => void
  children: ReactNode
}

/** The drawer every create and edit form opens in. Mount it when needed; it is open while mounted. */
export function FormSheet({
  title,
  description,
  guard,
  restart,
  isSubmitting,
  error,
  readOnly = false,
  onSubmit,
  onSaveAndAdd,
  onClose,
  children,
}: FormSheetProps) {
  const { t } = useTranslation()
  const formId = useId()

  const requestClose = () => void guard.requestLeave(onClose)

  return (
    <Drawer onClose={requestClose} {...(!description && { 'aria-describedby': undefined })}>
      <SheetHeader className="border-b px-6 py-4">
        <SheetTitle>{title}</SheetTitle>
        {description && <SheetDescription>{description}</SheetDescription>}
      </SheetHeader>
      <form
        id={formId}
        ref={restart.form}
        noValidate
        onSubmit={onSubmit}
        className="flex-1 space-y-5 overflow-y-auto px-6 py-5"
      >
        {error && <FormError>{error}</FormError>}
        {children}
      </form>
      <SheetFooter className="flex-row flex-wrap justify-end border-t px-4 py-3 sm:px-6">
        {guard.isDirty && !readOnly && <ResetButton disabled={isSubmitting} onClick={restart.startOver} />}
        <Button variant="outline" disabled={isSubmitting} onClick={requestClose}>
          {readOnly ? t('common.close') : t('common.cancel')}
        </Button>
        {onSaveAndAdd && <SaveAndAddButton disabled={isSubmitting} onClick={onSaveAndAdd} />}
        {!readOnly && (
          <Button type="submit" form={formId} disabled={isSubmitting}>
            {isSubmitting && <Loader2Icon className="animate-spin" />}
            {t('common.save')}
          </Button>
        )}
      </SheetFooter>
    </Drawer>
  )
}

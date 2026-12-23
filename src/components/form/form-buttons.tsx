import { RotateCcwIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'

interface FormButtonProps {
  disabled: boolean
  onClick: () => void
}

/** Stands apart from the buttons that save or leave. */
export function ResetButton(props: FormButtonProps) {
  const { t } = useTranslation()
  return (
    <Button type="button" variant="ghost" className="mr-auto text-muted-foreground" {...props}>
      <RotateCcwIcon />
      {t('common.reset')}
    </Button>
  )
}

/** Not a submit button: the Enter key presses the first one of a form, and has to mean "Save". */
export function SaveAndAddButton({ disabled, onClick }: FormButtonProps) {
  const { t } = useTranslation()
  return (
    <Button
      type="button"
      variant="outline"
      disabled={disabled}
      // The second click of a double click may find the form saved and empty again.
      onClick={({ detail }) => detail <= 1 && onClick()}
    >
      {t('common.saveAndAdd')}
    </Button>
  )
}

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
export function SaveAndAddButton(props: FormButtonProps) {
  const { t } = useTranslation()
  return (
    <Button type="button" variant="outline" {...props}>
      {t('common.saveAndAdd')}
    </Button>
  )
}

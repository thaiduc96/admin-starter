import { XIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { DialogClose } from '@/components/ui/dialog'

/** The cross of a drawer or dialog, in the user's language; the one of shadcn/ui speaks English only. */
export function CloseButton() {
  const { t } = useTranslation()
  return (
    <DialogClose asChild>
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label={t('common.close')}
        className="absolute top-3 right-3 text-muted-foreground"
      >
        <XIcon />
      </Button>
    </DialogClose>
  )
}

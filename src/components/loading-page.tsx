import { LoaderCircleIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'

export function LoadingPage() {
  const { t } = useTranslation()
  return (
    <output className="flex min-h-[60vh] items-center justify-center text-muted-foreground">
      <LoaderCircleIcon className="size-6 animate-spin" aria-hidden />
      <span className="sr-only">{t('common.loading')}</span>
    </output>
  )
}

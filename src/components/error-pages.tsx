import { Link } from '@tanstack/react-router'
import { FileQuestionIcon, LockIcon, TriangleAlertIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { ApiError } from '@/api/client'
import { EmptyState } from '@/components/empty-state'
import { Button } from '@/components/ui/button'
import { usePageTitle } from '@/lib/page-title'

function HomeButton() {
  const { t } = useTranslation()
  return (
    <Button asChild variant="outline">
      <Link to="/">{t('errors.home')}</Link>
    </Button>
  )
}

export function NotFoundPage() {
  const { t } = useTranslation()
  usePageTitle(t('errors.notFoundTitle'))
  return (
    <EmptyState icon={FileQuestionIcon} title={t('errors.notFoundTitle')} hint={t('errors.notFoundBody')}>
      <HomeButton />
    </EmptyState>
  )
}

export function ForbiddenPage() {
  const { t } = useTranslation()
  usePageTitle(t('errors.forbiddenTitle'))
  return (
    <EmptyState icon={LockIcon} title={t('errors.forbiddenTitle')} hint={t('errors.forbiddenBody')}>
      <HomeButton />
    </EmptyState>
  )
}

export function CrashPage({ error }: { error: unknown }) {
  const { t } = useTranslation()
  usePageTitle(t('errors.crashTitle'))
  return (
    <EmptyState
      icon={TriangleAlertIcon}
      title={t('errors.crashTitle')}
      hint={error instanceof ApiError ? error.message : t('errors.crashBody')}
    >
      <Button variant="outline" onClick={() => window.location.reload()}>
        {t('errors.reload')}
      </Button>
    </EmptyState>
  )
}

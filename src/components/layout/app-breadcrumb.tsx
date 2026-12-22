import { useMatchRoute } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { NAVIGATION } from '@/app/navigation'
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb'

export function AppBreadcrumb() {
  const { t } = useTranslation()
  const matchRoute = useMatchRoute()
  const isCurrent = (to: string) => Boolean(matchRoute({ to, fuzzy: to !== '/' }))
  const group = NAVIGATION.find(({ items }) => items.some((item) => isCurrent(item.to)))
  const page = group?.items.find((item) => isCurrent(item.to))
  if (!group || !page) return null

  return (
    <Breadcrumb aria-label={t('nav.breadcrumb')} className="hidden min-w-0 md:block">
      <BreadcrumbList className="flex-nowrap whitespace-nowrap">
        <BreadcrumbItem>{t(`nav.${group.label}`)}</BreadcrumbItem>
        <BreadcrumbSeparator />
        <BreadcrumbItem>
          <BreadcrumbPage>{t(`nav.${page.label}`)}</BreadcrumbPage>
        </BreadcrumbItem>
      </BreadcrumbList>
    </Breadcrumb>
  )
}
